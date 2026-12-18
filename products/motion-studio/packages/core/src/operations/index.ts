import { BakeSimulationSchema, bakeSimulation, SimulationError } from "../simulation";
import { DepthSchema } from "../depth";
import { BehaviorSchema } from "../behavior";
import { isEffect } from "../effects";
import { ApplyEffectSchema, applyEffect } from "../effects/operation";
import { compileSequence, SequenceSchema, type SequenceReport } from "../choreography";
import { endsHidden } from "../timing/terminal";
import { PlaybackSchema } from "../timing/clock";
import { alignmentDelta } from "../timing/align";
import { z } from "zod";
import { EaseSchema, ProjectSchema, TriggerSchema, type Project, type Track } from "../schema";
import { isLocked } from "../visibility";
import { staggerChildren } from "../split";
import { timelineDuration } from "../sample";

const time = z.number().int().nonnegative();
const policy = z.enum(["scale", "keep"]);
const location = { trackId: z.string(), atMs: time };
export const OperationSchema = z.discriminatedUnion("op", [
  BakeSimulationSchema,
  z.strictObject({ op: z.literal("setDepth"), depth: DepthSchema.nullable() }),
  z.strictObject({
    op: z.literal("setBehavior"),
    target: z.string(),
    behavior: BehaviorSchema.nullable(),
  }),
  ApplyEffectSchema,
  SequenceSchema.extend({ op: z.literal("composeSequence") }),
  z.strictObject({
    op: z.literal("setPlayback"),
    timelineId: z.string(),
    playback: PlaybackSchema.nullable(),
  }),
  z.strictObject({
    op: z.literal("alignMarker"),
    timelineId: z.string(),
    trackIds: z.array(z.string()).min(1),
    markerId: z.string(),
    edge: z.enum(["start", "end"]),
    offsetMs: z.number().int(),
  }),
  z.strictObject({
    op: z.literal("scaleTime"),
    timelineId: z.string(),
    factor: z.number().positive(),
    keys: z
      .array(z.strictObject({ trackId: z.string(), t: time }))
      .min(1)
      .optional(),
    markers: policy.optional(),
    stagger: policy.optional(),
  }),
  z.strictObject({ op: z.literal("setEase"), ...location, ease: EaseSchema }),
  z.strictObject({ op: z.literal("setTransform"), ...location, value: z.number() }),
  z.strictObject({ op: z.literal("setTrigger"), timelineId: z.string(), trigger: TriggerSchema }),
]);
export type Operation = z.infer<typeof OperationSchema>;
export type OperationChange = {
  timelineId: string;
  trackId?: string;
  path: string;
  before: unknown;
  after: unknown;
};
export type OperationIssue = {
  itemId?: string;
  cycle?: string[];
  code: string;
  message: string;
  path: string;
  suggestion: string;
  timelineId?: string;
  trackId?: string;
};
type Result =
  | {
      ok: true;
      project: Project;
      changes: OperationChange[];
      warnings: string[];
      sequences?: SequenceReport[];
      simulation?: ReturnType<typeof bakeSimulation>["report"];
    }
  | { ok: false; issues: OperationIssue[] };
export type OperationHandler = (
  draft: Project,
  operation: Readonly<Record<string, unknown>>,
  changes: OperationChange[],
) => OperationIssue | undefined;

/** What to try next, by kind of rejection. Falls back to the generic advice. */
function suggestionFor(path: string, message: string) {
  if (path.startsWith("depth."))
    return "Depth is checked against every track in the project. Remove or move the listed tracks, or build the depth scene in its own project.";
  if (message.startsWith("A native behavior owns"))
    return "Keep only an independent opacity track on this layer, or remove the behavior first.";
  return "Correct the operation and preview again.";
}

/** Stable JSON for the UTF-8 SHA-256 digest used by clients. Array order is significant. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : item,
  );
}

class InvalidEdit extends Error {
  constructor(readonly issue: OperationIssue) {
    super(issue.message);
  }
}

/** Plan on an isolated copy. Extension handlers are trusted local code, never project data. */
export function planOperations(
  input: Project,
  operations: readonly unknown[],
  handlers?: ReadonlyMap<string, OperationHandler>,
): Result {
  let simulation: ReturnType<typeof bakeSimulation>["report"] | undefined;
  const changes: OperationChange[] = [];
  const warnings: string[] = [];
  const sequences: SequenceReport[] = [];
  const baseline = ProjectSchema.safeParse(input);
  if (!baseline.success)
    return {
      ok: false,
      issues: baseline.error.issues.map((i) => ({
        code: "INVALID_DRAFT",
        message: i.message,
        path: i.path.join("."),
        suggestion: "Repair the project before planning edits.",
      })),
    };
  const project = baseline.data;
  try {
    for (const [index, raw] of operations.entries()) {
      const path = "operations[" + index + "]";
      function fail(
        code: string,
        message: string,
        suggestion = "Check the current project IDs and retry.",
        ids: { timelineId?: string; trackId?: string } = {},
      ): never {
        throw new InvalidEdit({ code, message, suggestion, path, ...ids });
      }
      const parsed = OperationSchema.safeParse(raw);
      if (!parsed.success) {
        const custom = z.record(z.string(), z.unknown()).safeParse(raw);
        const name = custom.success ? custom.data.op : undefined;
        const handler =
          typeof name === "string" &&
          !OperationSchema.options.some((o) => o.shape.op.value === name)
            ? handlers?.get(name)
            : undefined;
        if (handler && custom.success) {
          const issue = handler(project, custom.data, changes);
          if (issue) throw new InvalidEdit(issue);
          continue;
        }
        return {
          ok: false,
          issues: parsed.error.issues.map((i) => ({
            code: "INVALID_OPERATION",
            message: i.message,
            path: [path, ...i.path].join("."),
            suggestion: "Check the operation fields and units.",
          })),
        };
      }
      const op = parsed.data;
      if (op.op === "bakeSimulation") {
        if (operations.length !== 1)
          fail(
            "SIMULATION_BATCH",
            "Review one simulation at a time.",
            "Send a single bakeSimulation operation.",
          );
        if (project.depth)
          fail(
            "SIMULATION_DEPTH",
            "A camera changes projected error.",
            "Remove depth before baking.",
          );
        if (project.timelines.some((t) => t.id === op.id))
          fail("SIMULATION_ID", "Timeline already exists.", "Choose a fresh simulation ID.", {
            timelineId: op.id,
          });
        try {
          const baked = bakeSimulation(op);
          simulation = baked.report;
          project.elements.push(...baked.elements);
          project.timelines.push(baked.timeline);
          changes.push({
            timelineId: op.id,
            path: "timelines",
            before: null,
            after: { layers: baked.elements.map((e) => e.id), keys: simulation.keys },
          });
        } catch (err) {
          if (err instanceof SimulationError)
            fail(err.code, err.message, "Reduce speed, duration or particle count.", {
              timelineId: op.id,
            });
          throw err;
        }
        continue;
      }
      if (op.op === "setDepth") {
        const before = project.depth ?? null;
        for (const el of project.elements)
          if (
            isLocked(project, el.id) &&
            canonicalJson(before?.layers.find((l) => l.id === el.id) ?? null) !==
              canonicalJson(op.depth?.layers.find((l) => l.id === el.id) ?? null)
          )
            fail("LOCKED_LAYER", "Unlock " + el.id + " before changing depth.");
        if (op.depth) project.depth = op.depth;
        else delete project.depth;
        if (canonicalJson(before) !== canonicalJson(op.depth))
          changes.push({ timelineId: "", path: "depth", before, after: op.depth });
        continue;
      }
      if (op.op === "setBehavior") {
        const el = project.elements.find((el) => el.id === op.target);
        if (!el) fail("UNKNOWN_TARGET", "Missing control " + op.target);
        if (isLocked(project, op.target))
          fail("LOCKED_LAYER", "Unlock " + op.target + " and its ancestors.");
        const before = el.behavior ?? null;
        if (op.behavior) el.behavior = op.behavior;
        else delete el.behavior;
        if (canonicalJson(before) !== canonicalJson(op.behavior))
          changes.push({
            timelineId: "",
            path: "elements/" + op.target + "/behavior",
            before,
            after: op.behavior,
          });
        continue;
      }
      const matches = project.timelines.filter((t) =>
        "timelineId" in op
          ? t.id === op.timelineId
          : t.tracks.some((track) => track.id === op.trackId),
      );
      const timeline = matches[0];
      if (!timeline || matches.length !== 1)
        fail("UNKNOWN_TARGET", "Missing or ambiguous timeline or track.");
      const timelineId = timeline.id;
      function checkTrack(track: Track) {
        if (
          isLocked(project, track.target) ||
          (track.stagger &&
            staggerChildren(project, track.target).some((child) => isLocked(project, child)))
        )
          fail(
            "LOCKED_LAYER",
            "Track " + track.id + " affects a locked layer.",
            "Unlock the layer or exclude the track.",
            { timelineId, trackId: track.id },
          );
      }
      function record(field: string, before: unknown, after: unknown, track?: Track) {
        if (canonicalJson(before) !== canonicalJson(after))
          changes.push({
            timelineId,
            ...(track && { trackId: track.id }),
            path: field,
            before: before ?? null,
            after,
          });
      }
      if (op.op === "applyEffect") {
        const issue = applyEffect(project, op, changes);
        if (issue) return { ok: false, issues: [issue] };
        continue;
      }
      if (op.op === "composeSequence") {
        const { op: _op, ...spec } = op;
        const result = compileSequence(project, spec);
        if (!result.ok)
          return {
            ok: false,
            issues: result.issues.map((issue) => ({ ...issue, path: path + "." + issue.path })),
          };
        const index = project.timelines.indexOf(timeline);
        const next = result.project.timelines[index]!;
        for (const [i, track] of timeline.tracks.entries()) {
          const updated = next.tracks[i]!;
          record("stagger", track.stagger ?? null, updated.stagger ?? null, track);
          record("keyframes", track.keyframes, updated.keyframes, track);
        }
        record("playback", timeline.playback ?? null, next.playback ?? null);
        // Preserve object identity for unrelated timelines and elements.
        project.timelines[index] = next;
        sequences.push(result.sequence);
        warnings.push(...result.warnings);
        continue;
      }
      if (op.op === "setPlayback") {
        if (canonicalJson(timeline.playback ?? null) === canonicalJson(op.playback)) continue;
        for (const track of timeline.tracks) checkTrack(track);
        // Keep v8 files readable. Reject new alternate playback ending on a hidden pose.
        if (endsHidden(timeline.tracks, op.playback))
          fail(
            "INVALID_PROJECT",
            "This alternate entrance ends hidden. Use an odd play count or a visible initial pose.",
          );
        record("playback", timeline.playback ?? null, op.playback);
        if (op.playback) timeline.playback = op.playback;
        else delete timeline.playback;
        continue;
      }
      if (op.op === "alignMarker") {
        const marker = timeline.markers.find((m) => m.id === op.markerId);
        if (!marker) fail("UNKNOWN_MARKER", "Choose an existing marker on this timeline.");
        const tracks = timeline.tracks.filter((t) => op.trackIds.includes(t.id));
        if (tracks.length !== op.trackIds.length || new Set(op.trackIds).size !== tracks.length)
          fail("UNKNOWN_TARGET", "Choose distinct existing tracks.");
        tracks.forEach(checkTrack);
        const delta = alignmentDelta(project, tracks, op.edge, marker.t + op.offsetMs);
        if (delta === null) fail("INVALID_TIME", "Alignment needs nonnegative integer key times.");
        for (const track of tracks) {
          for (const key of track.keyframes) {
            record("keyframes[" + key.t + "].t", key.t, key.t + delta, track);
            key.t += delta;
          }
        }
        continue;
      }
      if (op.op === "setTrigger") {
        for (const track of timeline.tracks) checkTrack(track);
        record("trigger", timeline.trigger, op.trigger);
        timeline.trigger = op.trigger;
        continue;
      }
      if (op.op !== "scaleTime") {
        const tracks = timeline.tracks.filter((t) => t.id === op.trackId);
        const track = tracks[0];
        if (!track || tracks.length !== 1) fail("UNKNOWN_TARGET", "Missing or ambiguous track.");
        checkTrack(track);
        const key = track.keyframes.find((k) => k.t === op.atMs);
        if (!key) fail("UNKNOWN_KEY", "No key at " + op.atMs + " ms on " + track.id);
        const field = "keyframes[" + key.t + "]";
        if (op.op === "setEase") {
          record(field + ".ease", key.ease, op.ease, track);
          key.ease = op.ease;
        } else {
          if (!["x", "y", "scale", "rotate"].includes(track.property))
            fail("INVALID_PROPERTY", "Expected an x, y, scale or rotate track.");
          record(field + ".v", key.v, op.value, track);
          key.v = op.value;
        }
        continue;
      }
      const selected = new Set(op.keys?.map((k) => k.trackId + ":" + k.t));
      const anchor = op.keys ? op.keys.reduce((a, k) => Math.min(a, k.t), Infinity) : 0;
      const scale = (t: number) => {
        const next = anchor + Math.round((t - anchor) * op.factor);
        if (next < 0 || !Number.isSafeInteger(next))
          fail(
            "INVALID_TIME",
            "The resulting time is outside the supported range.",
            "Reduce the factor or keep marker times.",
          );
        // The editor materializes every frame on the ruler and samples paths every 25 ms.
        // Keep a mistyped duration from allocating millions of cells. Longer existing
        // timings can still be shortened or preserved.
        if (next > 3_600_000 && next > t)
          fail(
            "INVALID_TIME",
            "Retiming would extend a key or marker past one hour.",
            "Use a shorter duration.",
          );
        return next;
      };
      for (const track of timeline.tracks) {
        const keys = track.keyframes.filter((k) => !op.keys || selected.has(track.id + ":" + k.t));
        if (!keys.length) continue;
        checkTrack(track);
        for (const key of keys) {
          const old = key.t;
          selected.delete(track.id + ":" + old);
          key.t = scale(old);
          record("keyframes[" + old + "].t", old, key.t, track);
        }
        for (let i = 1; i < track.keyframes.length; i++) {
          const prev = track.keyframes[i - 1]!.t;
          const next = track.keyframes[i]!.t;
          if (prev >= next)
            fail(
              "KEY_COLLISION",
              "Keys on " + track.id + " collide or cross at " + prev + " and " + next + " ms.",
              "Increase spacing or include the adjacent key.",
              { timelineId, trackId: track.id },
            );
        }
        if (track.stagger && (op.stagger ?? (op.keys ? "keep" : "scale")) === "scale") {
          const each = Math.round(track.stagger.each * op.factor);
          record("stagger.each", track.stagger.each, each, track);
          track.stagger.each = each;
        }
      }
      if (
        selected.size ||
        (op.keys && new Set(op.keys.map((k) => k.trackId + ":" + k.t)).size !== op.keys.length)
      )
        fail("UNKNOWN_KEY", "Selection includes missing or duplicate keys.");
      if ((op.markers ?? (op.keys ? "keep" : "scale")) === "scale")
        for (const marker of timeline.markers) {
          const t = scale(marker.t);
          record("markers[" + marker.id + "].t", marker.t, t);
          marker.t = t;
        }
      if (timeline.trigger.type === "scroll" || timeline.trigger.type === "pin")
        warnings.push("Retiming changes key times but keeps the scroll distance.");
    }
    const result = ProjectSchema.safeParse(project);
    if (!result.success)
      return {
        ok: false,
        issues: result.error.issues.map((i) => ({
          code: "INVALID_PROJECT",
          path: i.path.join("."),
          message: i.message,
          suggestion: suggestionFor(i.path.join("."), i.message),
        })),
      };
    for (const timeline of result.data.timelines)
      if (timelineDuration(timeline, result.data) > Number.MAX_SAFE_INTEGER)
        failDuration(timeline.id);
    const painted = new Set(
      result.data.timelines.flatMap((t) =>
        t.tracks.filter((k) => isEffect(k.property)).map((k) => k.target),
      ),
    );
    if (painted.size >= 20)
      warnings.push(
        "Effects on 20 or more layers can increase paint work. Profile the exported scene.",
      );
    return {
      ok: true,
      project: result.data,
      changes,
      warnings,
      ...(simulation && { simulation }),
      ...(sequences.length && { sequences }),
    };
  } catch (error) {
    if (error instanceof InvalidEdit) return { ok: false, issues: [error.issue] };
    throw error;
  }
}
function failDuration(timelineId: string): never {
  throw new InvalidEdit({
    code: "INVALID_TIME",
    timelineId,
    path: "tracks",
    message: "Playback duration is too large.",
    suggestion: "Reduce the factor.",
  });
}
