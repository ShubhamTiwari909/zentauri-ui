import { direct, directionOp } from "@motion-studio/core/direction";
import { scenePlanner, sceneOperation, type SceneCandidate } from "@motion-studio/core";
import { recipeHandlers, recipeOperation } from "../catalog";
import { createHash } from "node:crypto";
import {
  canonicalJson,
  OperationSchema,
  planOperations,
  projectDepth,
  cameraPose,
} from "@motion-studio/core";
import {
  analyzeExport,
  DEFAULT_EXPORT_OPTIONS,
  EXPORT_TARGETS,
  targetId,
} from "@motion-studio/exporters";
import { z } from "zod";
import { report, validate } from "../validate";
import { toDraft, type Workspace } from "../workspace";

export const batchSchema = z.strictObject({
  version: z.literal(1),
  projectId: z.string(),
  baseRevision: z.number().int().nonnegative(),
  requestId: z.string().min(1).max(128),
  dryRun: z.boolean().default(true),
  candidateDigest: z.string().optional(),
  operations: z
    .array(z.union([OperationSchema, recipeOperation, sceneOperation, directionOp]))
    .min(1)
    .max(100),
  target: z.string().optional(),
  noScript: z.boolean().default(false),
  detail: z
    .enum(["full", "summary"])
    .default("full")
    .describe(
      "summary replaces the per-key changes list with counts per timeline and the first five changes. Use it for large edits such as baked simulations.",
    ),
});
type Batch = z.infer<typeof batchSchema>;
type Response = Record<string, unknown>;
const digest = (data: unknown) => createHash("sha256").update(canonicalJson(data)).digest("hex");
const error = (
  code: string,
  message: string,
  suggestion = "Read get_project with includeRevision and preview again.",
) => ({ ok: false, issues: [{ code, message, suggestion }] });
type Cached = { at: number; hash: string; preview?: string; result: Response };
type Entry = ReturnType<Workspace["get"]>;
/** One cache per open entry. Closing and reopening the same ID starts a new session. */
const requests = new WeakMap<Entry, Map<string, Cached>>();

/** Counts instead of every key: a bake or a 100-track sequence is hundreds of thousands of characters. */
function summarize(changes: { timelineId: string }[]) {
  const byTimeline: Record<string, number> = {};
  for (const { timelineId } of changes)
    byTimeline[timelineId || "(project)"] = (byTimeline[timelineId || "(project)"] ?? 0) + 1;
  return { count: changes.length, byTimeline, first: changes.slice(0, 5) };
}

type Sequence = {
  trackIds: string[];
  sourceMap: { itemId: string; fromMs: number[] }[];
};
/**
 * Placements say where each item landed. The source map lists every key's old and new time for
 * every track, which is most of a large sequence's response, so a summary keeps counts per item.
 */
function summarizeSequences<T extends Sequence>(sequences: T[]) {
  return sequences.map(({ trackIds, sourceMap, ...rest }) => {
    const items = new Map<string, { itemId: string; tracks: number; keys: number }>();
    for (const entry of sourceMap) {
      const item = items.get(entry.itemId) ?? { itemId: entry.itemId, tracks: 0, keys: 0 };
      item.tracks += 1;
      item.keys += entry.fromMs.length;
      items.set(entry.itemId, item);
    }
    return { ...rest, trackCount: trackIds.length, sourceMapSummary: [...items.values()] };
  });
}

/** Synchronous compare-and-swap. No yield between the revision check and replacement. */
export function applyBatch(workspace: Workspace, args: Batch): Response {
  const { projectId, requestId, dryRun, baseRevision, operations } = args;
  const entry = workspace.get(projectId);
  const cache = requests.get(entry) ?? new Map<string, Cached>();
  requests.set(entry, cache);
  const now = Date.now();
  for (const [id, request] of cache) if (now - request.at >= 15 * 60_000) cache.delete(id);
  const hash = digest(args);
  const previous = cache.get(requestId);
  if (previous)
    return previous.hash === hash
      ? previous.result
      : error(
          "REQUEST_CONFLICT",
          "This request ID already identifies another operation.",
          "Use a new request ID.",
        );
  if (entry.revision !== baseRevision)
    return error("STALE_REVISION", "The project has changed since the supplied revision.");
  const validation = validate(entry.draft);
  if (!validation.ok)
    return {
      ...error(
        "INVALID_DRAFT",
        "Repair the draft before applying operations.",
        "Use validate_project and the draft editing tools.",
      ),
      validation: report(validation),
    };
  const scene = operations.find((op) => op.op === "composeScene");
  if (scene && operations.length > 1)
    return error("SCENE_BATCH", "Review a single composition before adding motion.");
  if (scene?.mode === "analyze" && !dryRun) return error("READ_ONLY", "Analyze is preview-only.");
  const family: SceneCandidate[] = [];
  const handlers = new Map(recipeHandlers);
  if (operations.some((op) => op.op === "directMotion") && operations.length !== 1)
    return error("DIRECTION_BATCH", "Review one direction at a time.");
  handlers.set("directMotion", direct);
  handlers.set(
    "composeScene",
    scenePlanner(undefined, (items) => family.push(...items)),
  );
  const candidate = planOperations(validation.project, operations, handlers);
  if (!candidate.ok) return candidate;
  const candidateDigest = digest(candidate.project);
  const preview = digest({
    baseRevision,
    operations,
    target: args.target,
    noScript: args.noScript,
    candidateDigest,
  });
  if (!dryRun) {
    if (args.candidateDigest !== candidateDigest)
      return error("DIGEST_MISMATCH", "The proposed project differs from the reviewed digest.");
    if (![...cache.values()].some((item) => item.preview === preview))
      return error(
        "PREVIEW_EXPIRED",
        "No matching preview in this session. Reopen and compare the document before retrying.",
      );
  }
  const options =
    args.target === undefined
      ? args.noScript
        ? DEFAULT_EXPORT_OPTIONS
        : undefined
      : EXPORT_TARGETS.find((t) => targetId(t) === args.target);
  if (args.target !== undefined && !options)
    return error(
      "UNKNOWN_TARGET",
      "Unknown export target.",
      "Read get_reference with topic exports.",
    );
  const analysis = options
    ? analyzeExport(candidate.project, options, { noScript: args.noScript })
    : undefined;
  const summary = report(validate(candidate.project));
  if (!dryRun && candidate.changes.length) workspace.replace(projectId, toDraft(candidate.project));
  const result = {
    ok: true,
    projectId,
    requestId,
    dryRun,
    revision: entry.revision,
    candidateDigest,
    ...(candidate.project.depth &&
      operations.some((op) => op.op === "setDepth") && {
        projection: [0, 0.5, 1].map((progress) => {
          const depth = candidate.project.depth!;
          const time = progress * depth.durationMs;
          const targets = new Set(depth.layers.map((l) => l.id));
          return {
            time,
            camera: cameraPose(depth, time),
            layers: projectDepth(candidate.project, time)
              .filter((l) => targets.has(l.id))
              .map(({ id, points, hidden, planeDistance }) => ({
                id,
                points,
                hidden,
                planeDistance,
              })),
          };
        }),
      }),
    ...(scene && {
      scenes: family.map(({ project, ...summary }, choice) => ({
        ...summary,
        choice,
        size: [project.project.width, project.project.height],
        digest: digest(project),
        // The export decision for this target, which is the default target unless one is given.
        targetId: targetId(options ?? DEFAULT_EXPORT_OPTIONS),
        target: analyzeExport(project, options ?? DEFAULT_EXPORT_OPTIONS, {
          noScript: args.noScript,
        }).decision,
      })),
    }),
    ...(candidate.simulation && { simulation: candidate.simulation }),
    ...(args.detail === "summary"
      ? { changeSummary: summarize(candidate.changes) }
      : { changes: candidate.changes }),
    warnings: candidate.warnings,
    ...(candidate.sequences && {
      sequences:
        args.detail === "summary" ? summarizeSequences(candidate.sequences) : candidate.sequences,
      capabilities: {
        bakedKeys: true,
        liveDependencies: false,
        clipRepeats: false,
        springReversal: false,
        thumbnails: "Render committed keys separately with local render_scene when available.",
      },
    }),
    validation: summary,
    ...(analysis && { analysis }),
  };
  cache.set(requestId, { at: now, hash, result, ...(dryRun && { preview }) });
  if (cache.size > 64) cache.delete(cache.keys().next().value!);
  return result;
}
