import { ProjectSchema, type Project, type Ease, type Track } from "../schema";
import { endsHidden } from "../timing/terminal";
import { isLocked } from "../visibility";
import { staggerChildren } from "../split";
import { staggerDelays, timelineDuration } from "../sample";
import { isSpring } from "../easing";
import { Conflict, SequenceSchema, schedule, type Item, type Node } from "./schedule";
import { ms, one, type Time } from "./time";
export { SequenceSchema };
export type SequenceReport = {
  timelineId: string;
  placements: { id: string; name: string; startMs: number; endMs: number }[];
  trackIds: string[];
  sourceMap: { itemId: string; trackId: string; fromMs: number[]; toMs: number[] }[];
  durationMs: number;
};
type Failure = {
  code: string;
  message: string;
  path: string;
  suggestion: string;
  timelineId?: string;
  itemId?: string;
  trackId?: string;
  cycle?: string[];
};
type Result =
  | { ok: true; project: Project; sequence: SequenceReport; warnings: string[] }
  | { ok: false; issues: Failure[] };
type Part = {
  track: Track;
  start: number;
  count: number;
  min: number;
  max: number;
  children: number;
};

function mirror(ease: Ease | undefined): Ease | undefined {
  if (Array.isArray(ease)) return [1 - ease[2], 1 - ease[3], 1 - ease[0], 1 - ease[1]];
  return ease === "easeIn" ? "easeOut" : ease === "easeOut" ? "easeIn" : ease;
}

/** Bake once. No rules, labels or group metadata enter the project file. */
export function compileSequence(input: Project, spec: unknown): Result {
  const parsed = SequenceSchema.safeParse(spec);
  if (!parsed.success)
    return {
      ok: false,
      issues: [
        {
          code: "INVALID_SEQUENCE",
          path: parsed.error.issues[0]!.path.join("."),
          message: parsed.error.issues[0]!.message,
          suggestion: "Use version 1 and 1–256 items.",
        },
      ],
    };
  const { timelineId, items, playback } = parsed.data;
  const source = ProjectSchema.safeParse(input);
  if (!source.success)
    return {
      ok: false,
      issues: [
        {
          code: "INVALID_DRAFT",
          timelineId,
          path: source.error.issues[0]!.path.join("."),
          message: source.error.issues[0]!.message,
          suggestion: "Repair the project before composing.",
        },
      ],
    };
  const project = source.data;
  try {
    const timeline = project.timelines.find((t) => t.id === timelineId);
    if (!timeline)
      throw new Conflict("UNKNOWN_TIMELINE", "Choose an existing timeline.", "timelineId");
    const used = new Set<string>();
    const byId = new Map(timeline.tracks.map((track) => [track.id, track]));
    const clips = new Map<string, { parts: Part[]; left: number; right: number }>();
    let keyCount = 0;
    function measure(item: Item, path: string) {
      let left = Infinity,
        right = -Infinity;
      const parts: Part[] = [];
      for (const id of item.trackIds!) {
        const track = byId.get(id);
        if (!track || used.has(id))
          throw new Conflict(
            track ? "DUPLICATE_TRACK" : "UNKNOWN_TRACK",
            "Select each track once on this timeline.",
            path,
            item.id,
            id,
          );
        used.add(id);
        const children = track.stagger ? staggerChildren(project, track.target) : [];
        if (isLocked(project, track.target) || children.some((c) => isLocked(project, c)))
          throw new Conflict(
            "LOCKED_LAYER",
            "Unlock the layer and affected children.",
            path,
            item.id,
            id,
          );
        const keys = track.keyframes;
        const start = item.rangeMs ? keys.findIndex((k) => k.t === item.rangeMs![0]) : 0;
        const last = item.rangeMs
          ? keys.findIndex((k) => k.t === item.rangeMs![1])
          : keys.length - 1;
        if (start < 0 || last < start)
          throw new Conflict(
            "UNKNOWN_KEY",
            "Select an ordered range with existing key times.",
            path,
            item.id,
            id,
          );
        const count = last - start + 1;
        keyCount += count * Math.max(children.length, 1);
        if (keyCount > 20000)
          throw new Conflict(
            "SEQUENCE_LIMIT",
            "Limit the sequence to 20,000 expanded keys.",
            path,
            item.id,
            id,
          );
        const delays = track.stagger ? staggerDelays(track.stagger, children.length) : [0];
        if (!delays.length)
          throw new Conflict("EMPTY_SPAN", "Stagger has no children.", path, item.id, id);
        const min = Math.min(...delays),
          max = Math.max(...delays);
        left = Math.min(left, keys[start]!.t + min);
        right = Math.max(right, keys[last]!.t + max);
        parts.push({ track, start, count, min, max, children: children.length });
      }
      clips.set(item.id, { parts, left, right });
      return ms(right).minus(ms(left));
    }
    const roots = schedule(items, new Map(timeline.markers.map((m) => [m.id, m.t])), measure);
    const placements: SequenceReport["placements"] = [],
      sourceMap: SequenceReport["sourceMap"] = [];
    const warnings: string[] = [];
    function visit(node: Node, origin: Time, parentRate: Time, flipped: boolean) {
      const { item, path } = node;
      const rate = parentRate.times(node.scale);
      const reversed = flipped !== !!item.reverse;
      const end = origin.plus(node.span.times(parentRate));
      if (end.compare(ms(Number.MAX_SAFE_INTEGER)) > 0)
        throw new Conflict("INVALID_TIME", "Time exceeds the safe range.", path, item.id);
      placements.push({
        id: item.id,
        name: item.name ?? item.id,
        startMs: origin.round(),
        endMs: end.round(),
      });
      for (const child of node.children) {
        const at = reversed
          ? end.minus(child.start.plus(child.span).times(rate))
          : origin.plus(child.start.times(rate));
        visit(child, at, rate, reversed);
      }
      const clip = clips.get(item.id);
      if (!clip) return;
      for (const { track, start, count, min, max, children } of clip.parts) {
        const keys = track.keyframes;
        const original = keys.slice(start, start + count);
        const fail = (code: string, message: string): never => {
          throw new Conflict(code, message, path, item.id, track.id);
        };
        if (track.stagger) {
          if (count !== keys.length && (rate.compare(one) || reversed))
            fail("PARTIAL_STAGGER", "Stretch or reverse the whole stagger.");
          if (reversed && track.stagger.from === "center" && children > 2)
            fail(
              "UNSUPPORTED_REVERSE",
              "Reversing a centered stagger requires an outside-in order unavailable in v8.",
            );
          const each = ms(track.stagger.each).times(rate);
          if (each.compare(ms(each.round())) !== 0 || each.round() < 1 || each.round() > 5000)
            fail("STAGGER_PRECISION", "Choose a rate giving an integer stagger of 1–5000 ms.");
          track.stagger.each = each.round();
          if (reversed && track.stagger.from !== "center")
            track.stagger.from = track.stagger.from === "first" ? "last" : "first";
        }
        const toMs = original.map((key) => {
          const delta = reversed
            ? ms(clip.right)
                .minus(ms(key.t))
                .minus(ms(min + max))
            : ms(key.t).minus(ms(clip.left));
          const at = origin.plus(delta.times(rate));
          if (at.compare(ms(0)) < 0)
            fail("NEGATIVE_TIME", "Allow room for the first stagger delay.");
          return at.round();
        });
        const baked = original.map((key, i) => {
          const output = { ...key, t: toMs[i]! };
          if (reversed) {
            const ease = i === 0 ? original.at(-1)!.ease : original[i - 1]!.ease;
            if (i > 0 && isSpring(ease))
              fail("UNSUPPORTED_REVERSE", "Replace the spring before reversing.");
            output.ease = i === 0 ? ease : mirror(ease);
            if (output.ease === undefined) delete output.ease;
          }
          return output;
        });
        if (reversed) baked.reverse();
        keys.splice(start, count, ...baked);
        if (keys.some((k, i) => i > 0 && k.t <= keys[i - 1]!.t))
          fail("KEY_COLLISION", "Rounded keys collide or cross untouched keys.");
        sourceMap.push({
          itemId: item.id,
          trackId: track.id,
          fromMs: original.map((k) => k.t),
          toMs,
        });
      }
    }
    for (const root of roots) visit(root, root.start, one, false);
    if (!used.size) throw new Conflict("EMPTY_SEQUENCE", "Include an animated track.", "items");
    if (playback !== undefined) {
      if (
        timeline.trigger.type !== "load" ||
        used.size !== timeline.tracks.length ||
        sourceMap.some(
          (m) =>
            timeline.tracks.find((t) => t.id === m.trackId)!.keyframes.length !== m.toMs.length,
        )
      )
        throw new Conflict(
          "UNSUPPORTED_PLAYBACK",
          "Repeat requires the complete load timeline.",
          "playback",
        );
      if (playback) timeline.playback = playback;
      else delete timeline.playback;
    }
    if (endsHidden(timeline.tracks, timeline.playback))
      throw new Conflict(
        "INVALID_PROJECT",
        "This alternate entrance ends hidden. Use an odd play count or a visible initial pose.",
        "playback",
      );
    const checked = ProjectSchema.safeParse(project);
    if (!checked.success)
      throw new Conflict(
        "INVALID_PROJECT",
        checked.error.issues[0]!.message,
        checked.error.issues[0]!.path.join("."),
      );
    const durationMs = timelineDuration(timeline, project);
    if (!Number.isSafeInteger(Math.ceil(durationMs)))
      throw new Conflict("INVALID_TIME", "Unsafe duration.", "items");
    if ((timeline.playback?.plays ?? 1) > 1 && durationMs > 5000)
      warnings.push("Repeated delivery above five seconds requires a pause control.");
    if (timeline.trigger.type === "scroll" || timeline.trigger.type === "pin")
      warnings.push("Scroll distance stays unchanged.");
    return {
      ok: true,
      project: checked.data,
      sequence: { timelineId, placements, trackIds: [...used], sourceMap, durationMs },
      warnings,
    };
  } catch (e) {
    if (!(e instanceof Conflict) && !(e instanceof RangeError)) throw e;
    const issue = e instanceof Conflict ? e : new Conflict("INVALID_TIME", e.message, "items");
    return {
      ok: false,
      issues: [
        {
          code: issue.code,
          message: issue.message,
          path: issue.path,
          timelineId,
          suggestion: "Adjust the indicated sequence row and preview again.",
          ...(issue.itemId && { itemId: issue.itemId }),
          ...(issue.trackId && { trackId: issue.trackId }),
          ...(issue.cycle && { cycle: issue.cycle }),
        },
      ],
    };
  }
}
