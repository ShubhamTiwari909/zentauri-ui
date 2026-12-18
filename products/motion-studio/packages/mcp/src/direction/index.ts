import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { briefSchema } from "@motion-studio/core/direction";
import { review } from "@motion-studio/exporters/direction";
import { validate, report } from "../validate";
import type { Workspace } from "../workspace";
import { renderScene } from "../visual";
import { localRunner, inspectExport } from "../inspection";
import { EXPORT_TARGETS, targetId } from "@motion-studio/exporters";

export const directionSchema = z.strictObject({
  projectId: z.string().min(1).max(160),
  baseRevision: z.number().int().nonnegative(),
  brief: briefSchema,
  capture: z.boolean().default(false),
});
export async function planBrief(
  workspace: Workspace,
  args: z.infer<typeof directionSchema>,
  cwd: string,
  signal: AbortSignal,
) {
  const { projectId, baseRevision, brief, capture } = args;
  const entry = workspace.get(projectId);
  const current = () => workspace.get(projectId) === entry && entry.revision === baseRevision;
  const issue = (code: string, path: string, message: string) => ({
    ok: false as const,
    issues: [{ code, path, message, suggestion: "Read the current revision and preview again." }],
  });
  if (!current()) return issue("STALE_REVISION", "baseRevision", "The source changed.");
  const validated = validate(entry.draft);
  if (!validated.ok) return { ok: false as const, validation: report(validated) };
  const plan = await review(validated.project, brief, baseRevision, signal);
  if (!plan.ok) return plan;
  const runner = localRunner();
  let scratch: string | undefined;
  let completed = false;
  try {
    const candidates = [];
    for (const candidate of plan.candidates) {
      signal.throwIfAborted();
      if (!current()) return issue("STALE_REVISION", "baseRevision", "The source changed.");
      const { project, operation, ...card } = candidate;
      const widths = [
        ...new Set(brief.sizes.map(([w]) => w).filter((w) => w >= 320 && w <= 1920)),
      ].slice(0, 3);
      const timesMs = plan.scenes.map((r) => Math.floor((r.start + r.end) / 2));
      const evidence: Record<string, unknown> = {
        status: runner ? "not requested" : "unavailable",
      };
      if (capture && runner && !widths.length) evidence.status = "unsupported widths";
      if (capture && runner && widths.length) {
        scratch ??= await mkdtemp(join(cwd, "direction-"));
        signal.throwIfAborted();
        const frames = await renderScene({
          project,
          cwd: scratch,
          current,
          signal,
          request: {
            version: 1,
            projectId,
            revision: baseRevision,
            source: "reference",
            mode: "sheet",
            widths,
            timesMs,
          },
        });
        evidence.status = frames.status;
        if ("file" in frames) evidence.reference = frames.file;
        else evidence.reason = frames.reason;
        const options = EXPORT_TARGETS.find(
          (t) =>
            ["react-css-waapi-ts", "vanilla-css-waapi-js"].includes(targetId(t)) &&
            card.score.outputs.some((o) => o.id === targetId(t) && o.status === "generated"),
        );
        if (options) {
          for (const reduced of [false, true]) {
            signal.throwIfAborted();
            if (!current()) return issue("STALE_REVISION", "baseRevision", "The source changed.");
            evidence[reduced ? "reduced" : "binding"] = await inspectExport(
              { project, cwd: scratch, options, widths, signal, reduced },
              runner,
            );
          }
        } else evidence.binding = "unavailable";
      }
      candidates.push({
        ...card,
        evidence,
        preview: {
          version: 1,
          projectId,
          baseRevision,
          dryRun: true,
          requestId: "direction-" + plan.planId + "-" + card.variant,
          operations: [operation],
        },
      });
    }
    signal.throwIfAborted();
    if (!current()) return issue("STALE_REVISION", "baseRevision", "The source changed.");
    completed = true;
    const { recommendation, ...summary } = plan;
    return {
      ...summary,
      candidates,
      recommendation: capture ? "Review captured evidence before choosing" : recommendation,
      capabilities: {
        renderer: runner ? "configured" : "unavailable",
        timing: "explicit keyframes",
        layouts: "existing roles or placeholders",
        media: "No encoder registered with the planner",
        iterationLimit: brief.maxRevisions,
      },
      sampledPreference: recommendation,
      next: "Preview one candidate with apply_operations. Compare its candidateDigest to digest, then commit that batch with a new requestId and dryRun false. Save separately.",
    };
  } finally {
    if (scratch && !completed) await rm(scratch, { recursive: true, force: true });
  }
}
