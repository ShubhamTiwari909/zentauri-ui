import { z } from "zod";
import { PlaybackSchema } from "../timing/clock";
import { ms, one, zero, type Time } from "./time";

const id = z.string().min(1).max(160);
const time = z.number().int().nonnegative();
// Parse children a level at a time so depth and total count are checked before recursion.
export const SequenceSchema = z.strictObject({
  version: z.literal(1),
  timelineId: id,
  items: z
    .array(z.unknown())
    .min(1)
    .max(256)
    .describe(
      "Rows with unique id, trackIds or nested items or label:true. Choose atMs, previous:true, markerId or after:{id,progress,offsetMs}. Optional offsetMs, speed or durationMs, reverse and rangeMs.",
    ),
  playback: PlaybackSchema.nullable().optional(),
});
const itemSchema = z.strictObject({
  id,
  name: z.string().max(160).optional(),
  trackIds: z.array(id).min(1).max(256).optional(),
  rangeMs: z.tuple([time, time]).optional(),
  items: z.array(z.unknown()).min(1).max(256).optional(),
  label: z.literal(true).optional(),
  atMs: z.number().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(),
  markerId: id.optional(),
  previous: z.literal(true).optional(),
  after: z
    .strictObject({
      id,
      progress: z.number().min(0).max(1).default(1),
      offsetMs: z.number().int().optional(),
    })
    .optional(),
  offsetMs: z.number().int().optional(),
  speed: z.number().positive().optional(),
  durationMs: z.number().int().positive().optional(),
  reverse: z.boolean().optional(),
});
export type Item = z.infer<typeof itemSchema>;
export class Conflict extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly path: string,
    readonly itemId?: string,
    readonly trackId?: string,
    readonly cycle?: string[],
  ) {
    super(message);
  }
}
export type Node = {
  item: Item;
  path: string;
  children: Node[];
  start: Time;
  span: Time;
  scale: Time;
};
export function schedule(
  input: unknown[],
  markers: Map<string, number>,
  measure: (item: Item, path: string) => Time,
) {
  const ids = new Set<string>();
  function group(items: unknown[], depth: number, base: string): Node[] {
    if (depth > 8 || ids.size + items.length > 256)
      throw new Conflict("SEQUENCE_LIMIT", "Use at most eight levels and 256 items.", base);
    const nodes: Node[] = items.map((raw, i) => {
      const path = base + "[" + i + "]";
      const parsed = itemSchema.safeParse(raw);
      if (!parsed.success)
        throw new Conflict("INVALID_CLIP", parsed.error.issues[0]!.message, path);
      const item = parsed.data;
      if (ids.has(item.id))
        throw new Conflict("DUPLICATE_ID", "Duplicate item " + item.id, path, item.id);
      ids.add(item.id);
      if (
        [item.trackIds, item.items, item.label].filter(Boolean).length !== 1 ||
        (item.rangeMs && !item.trackIds) ||
        (item.speed !== undefined && item.durationMs !== undefined) ||
        (item.label && (item.durationMs || item.speed || item.reverse))
      )
        throw new Conflict(
          "INVALID_CLIP",
          "Choose one clip, group or label and one stretch rule.",
          path,
          item.id,
        );
      if (
        [item.atMs, item.markerId, item.previous, item.after].filter((v) => v !== undefined)
          .length > 1 ||
        (item.after?.offsetMs !== undefined && item.offsetMs !== undefined)
      )
        throw new Conflict("INVALID_ANCHOR", "Choose one anchor and one offset.", path, item.id);
      return { item, path, children: [], start: zero, span: zero, scale: one };
    });
    const dependencies = new Map<Node, Node>();
    for (const [i, node] of nodes.entries()) {
      const { item, path } = node;
      if (item.items) node.children = group(item.items, depth + 1, path + ".items");
      const duration = item.items ? extent(node.children) : item.label ? zero : measure(item, path);
      if (item.durationMs && !duration.compare(zero))
        throw new Conflict("EMPTY_SPAN", "Cannot stretch a zero-length clip.", path, item.id);
      node.scale = item.durationMs
        ? ms(item.durationMs).over(duration)
        : one.over(ms(item.speed ?? 1));
      node.span = duration.times(node.scale);
      if (item.after || item.previous) {
        const dep = item.previous ? nodes[i - 1] : nodes.find((n) => n.item.id === item.after?.id);
        if (!dep)
          throw new Conflict(
            "UNKNOWN_ANCHOR",
            "Choose an existing sibling or a previous row.",
            path,
            item.id,
          );
        dependencies.set(node, dep);
      } else {
        const anchor = item.markerId ? markers.get(item.markerId) : (item.atMs ?? 0);
        if (anchor === undefined)
          throw new Conflict("UNKNOWN_MARKER", "Marker no longer exists.", path, item.id);
        node.start = ms(anchor);
      }
    }
    // Select the earliest ready sibling, including forward references.
    const pending = new Set(nodes);
    while (pending.size) {
      const ready = nodes.find((n) => pending.has(n) && !pending.has(dependencies.get(n)!));
      if (!ready) {
        const chain: Node[] = [];
        let n = pending.values().next().value!;
        while (!chain.includes(n)) {
          chain.push(n);
          n = dependencies.get(n)!;
        }
        const cycle = [...chain.slice(chain.indexOf(n)), n].map((v) => v.item.id);
        throw new Conflict(
          "SEQUENCE_CYCLE",
          cycle.join(" → "),
          n.path,
          n.item.id,
          undefined,
          cycle,
        );
      }
      const dep = dependencies.get(ready),
        { item } = ready;
      if (dep) ready.start = dep.start.plus(dep.span.times(ms(item.after?.progress ?? 1)));
      ready.start = ready.start.plus(ms(item.offsetMs ?? item.after?.offsetMs ?? 0));
      if (ready.start.compare(zero) < 0)
        throw new Conflict("NEGATIVE_TIME", "The clip starts before zero.", ready.path, item.id);
      pending.delete(ready);
    }
    return nodes;
  }
  return group(input, 1, "items");
}
function extent(nodes: Node[]) {
  return nodes.reduce((end, n) => {
    const to = n.start.plus(n.span);
    return to.compare(end) > 0 ? to : end;
  }, zero);
}
