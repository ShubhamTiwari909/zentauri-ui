import { canonicalJson, sampleProject, type Project } from "@motion-studio/core";
import {
  briefSchema,
  planDirection,
  scenes,
  styles,
  timelineId,
  type Brief,
  type DirectionOp,
} from "@motion-studio/core/direction";
import { analyzeExport, exportProject, EXPORT_TARGETS, targetId } from "../index";

export async function digest(value: unknown) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonicalJson(value)),
  );
  return Array.from(new Uint8Array(hash), (x) => x.toString(16).padStart(2, "0")).join("");
}

function targets(project: Project, b: Brief) {
  return b.outputs.map((id) => {
    const options = EXPORT_TARGETS.find((o) => targetId(o) === id);
    if (!options)
      return { id, status: "unavailable", reason: "No local generator for this target." };
    const report = analyzeExport(project, options);
    if (report.decision !== "allow")
      return { id, status: report.decision, reason: report.issues[0]?.message };
    try {
      const output = exportProject(project, options);
      return {
        id,
        status: "generated",
        sourceBytes: output.files.reduce(
          (sum, file) => sum + new TextEncoder().encode(file.contents).length,
          0,
        ),
      };
    } catch {
      return { id, status: "failed", reason: "Could not generate web files." };
    }
  });
}

function measure(project: Project, b: Brief) {
  const width = Math.min(project.project.width, ...b.sizes.map(([w]) => w));
  const height = Math.min(project.project.height, ...b.sizes.map(([, h]) => h));
  const timeline = project.timelines.find((t) => t.id === timelineId)!;
  const observations: {
    code: string;
    itemId: string;
    time: number;
    path: string;
    suggestion: string;
  }[] = [];
  const ranges = scenes(b);
  const times = new Set([
    0,
    b.durationMs,
    ...timeline.tracks.flatMap((t) => t.keyframes.map((k) => k.t)),
    ...ranges.map((r) => Math.floor((r.start + r.end) / 2)),
  ]);
  const add = (code: string, itemId: string, time: number, suggestion: string) => {
    if (!observations.some((o) => o.code === code && o.itemId === itemId))
      observations.push({ code, itemId, time, path: "elements." + itemId, suggestion });
  };
  let dwell = 0;
  for (const r of ranges) {
    const ready = timeline.tracks.find((t) => t.target === r.role && t.property === "opacity")!
      .keyframes[1]!.t;
    const ms = r.end - ready;
    dwell += ms;
    if (ms < 500) add("SHORT_DWELL", r.role, ready, "Use a longer brief or faster profile.");
  }
  for (const time of [...times].sort((a, b) => a - b)) {
    const values = sampleProject(project, time);
    const boxes = ranges.flatMap(({ role, start, end }) => {
      const e = project.elements.find((l) => l.id === role)!;
      const f = e.frame,
        v = values.get(role);
      const opacity = Number(v?.opacity ?? 1);
      const x = f.x + Number(v?.x ?? 0),
        y = f.y + Number(v?.y ?? 0);
      if (time === b.durationMs && (opacity < 0.5 || x !== f.x || y !== f.y))
        add("TERMINAL", role, time, "Check opacity and final pose.");
      if (
        time === Math.floor((start + end) / 2) &&
        (opacity < 0.5 || (e.type === "text" && !e.content.trim()))
      )
        add("VISIBILITY", role, time, "Review required content.");
      if (x < 0 || y < 0 || x + f.width > width + 0.001 || y + f.height > height + 0.001)
        add("CLIP", role, time, "Fit the entrance inside the stage.");
      if (opacity < 0.5) return [];
      return [{ role, x, y, right: x + f.width, bottom: y + f.height }];
    });
    for (const [i, a] of boxes.entries())
      for (const other of boxes.slice(i + 1)) {
        if (
          Math.min(a.right, other.right) > Math.max(a.x, other.x) &&
          Math.min(a.bottom, other.bottom) > Math.max(a.y, other.y)
        )
          add(
            "COLLISION",
            other.role,
            time,
            "Separate from " + a.role + " or confirm intentional overlap.",
          );
      }
  }
  const outputs = targets(project, b);
  const failures =
    observations.length +
    outputs.filter((o) => o.status === "failed" || o.status === "block").length;
  return {
    observations,
    outputs,
    failures,
    dwellMs: dwell,
    samples: times.size,
    reduced: "Static resting bounds checked at end. Runtime unverified.",
    sizes: b.sizes.map(([w, h]) => ({
      width: w,
      height: h,

      status: "intrinsic role bounds",
    })),
  };
}
export async function review(
  source: Project,
  input: Brief,
  revision: number,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted();
  if (canonicalJson(source).length > 1000000)
    return {
      ok: false as const,
      issues: [
        {
          code: "DIRECTION_LIMIT",
          path: "project",
          message: "Review a smaller project.",
          suggestion: "Keep the source below one million JSON characters.",
        },
      ],
    };
  const b = briefSchema.parse(input);
  const originalDigest = await digest(source);
  const planId = await digest({
    supportedOutputs: b.outputs.filter((id) => EXPORT_TARGETS.some((t) => targetId(t) === id)),
    brief: b,
    originalDigest,
    revision,
    profile: styles[b.style],
    version: 1,
  });
  const missing = b.roles.filter((role) => !source.elements.some((e) => e.id === role));
  const candidates = [];
  for (const variant of (["rise", "slide"] as const).slice(0, b.maxVariants)) {
    let operation: DirectionOp = { op: "directMotion", brief: b, variant, fits: [] };
    const history: {
      digest: string;
      score: ReturnType<typeof measure>;
      fit: string | undefined;
    }[] = [];
    let best;
    let stop = "budget";
    for (let round = 0; round <= b.maxRevisions; round++) {
      signal?.throwIfAborted();
      const result = planDirection(source, operation);
      if (!result.ok) return result;
      const candidateDigest = await digest(result.project);
      if (history.some((h) => h.digest === candidateDigest)) {
        stop = "repeated digest";
        break;
      }
      const score = measure(result.project, b);
      history.push({ digest: candidateDigest, score, fit: operation.fits.at(-1) });
      if (best && score.failures >= best.score.failures) {
        stop = "no improvement";
        break;
      }
      best = {
        variant,
        operation,
        project: result.project,
        digest: candidateDigest,
        changes: result.changes,
        score,
      };
      const clip = score.observations.find(
        (o) => o.code === "CLIP" && !operation.fits.includes(o.itemId),
      );
      if (!clip) {
        stop = score.failures ? "manual review" : "checks complete";
        break;
      }
      operation = { ...operation, fits: [...operation.fits, clip.itemId] };
    }
    if (best) candidates.push({ ...best, history, stop });
  }
  signal?.throwIfAborted();
  const ranked = [...candidates].sort(
    (a, b) => a.score.failures - b.score.failures || b.score.dwellMs - a.score.dwellMs,
  );
  const first = ranked[0]!;
  return {
    ok: true as const,
    planId,
    revision,
    originalDigest,
    profile: styles[b.style],
    scenes: scenes(b),
    missing,
    assumptions: [
      "Role IDs map to existing layers. Missing roles use editable text.",
      "One load pass. Style is a recommendation. Role frames use the common area of the requested sizes.",
    ],
    unresolved: [
      "Review hierarchy, intent and pacing.",
      "Check text wrapping and other layers in a rendered preview.",
    ],
    recommendation: first.variant,
    reason:
      "Fewest sampled issues, then longest settled reading time. Visual quality needs review.",
    candidates,
  };
}
