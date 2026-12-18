import {
  ProjectSchema,
  passDuration,
  timelineDuration,
  isSpring,
  withoutHidden,
  type Project,
} from "@motion-studio/core";
import { checkCompatibility } from "@motion-studio/engines";
import { allTargets, installPackages, targetFor } from "../targets";
import { targetId, type ExportOptions } from "../types";

export type ExportConstraints = { noScript?: boolean };
type Diagnostic = {
  code: "SCRIPT_REQUIRED" | "UNSUPPORTED_FEATURE" | "APPROXIMATED_FEATURE";
  severity: "error" | "warning";
  message: string;
  suggestion: string;
  elementId?: string;
  trackId?: string;
  timelineId?: string;
};
export type ExportReport = {
  version: 1;
  targetId: string;
  decision: "allow" | "review" | "block";
  requiresScript: boolean;
  triggers: string[];
  sampled: string[];
  install: string[];
  omittedIds: string[];
  issues: Diagnostic[];
};

const targets = new Set(allTargets().map(targetId));
export function prepareExport(
  input: Project,
  options: ExportOptions,
  constraints: ExportConstraints = {},
) {
  if (!targets.has(targetId(options)))
    throw new Error("Invalid export target: " + targetId(options));
  if (input.depth) ProjectSchema.parse(input);
  const { project, leftOut } = withoutHidden(input);
  const target = targetFor(options);
  const compatibility = checkCompatibility(project, target.engine.info);
  const issues: Diagnostic[] = compatibility.map(({ support, message, ...location }) => ({
    code: support === "none" ? "UNSUPPORTED_FEATURE" : "APPROXIMATED_FEATURE",
    severity: support === "none" ? "error" : "warning",
    message,
    ...location,
    suggestion:
      support === "none"
        ? "Choose another engine or remove this feature."
        : "Review the difference before exporting.",
  }));
  if ("simulation" in input)
    issues.push({
      code: "UNSUPPORTED_FEATURE",
      severity: "error",
      message: "Unbaked simulation cannot be exported.",
      suggestion: "Use bakeSimulation with recorded inputs before exporting.",
    });
  if (project.depth && targetId(options) !== "vanilla-css-waapi-js")
    issues.push({
      code: "UNSUPPORTED_FEATURE",
      severity: "error",
      message: "Depth requires a preserve-3d camera and a Web Animations controller.",
      suggestion: "Choose Vanilla CSS WAAPI JS or reset depth.",
    });
  // The stroke keeps its width as the frame stretches the path (non-scaling stroke), and browsers
  // then measure the dash in screen pixels. A drawn path is exact only at scale 1.
  const drawn = new Set(
    project.timelines.flatMap((t) =>
      t.tracks.filter((k) => k.property === "draw").map((k) => k.target),
    ),
  );
  for (const el of project.elements)
    if (el.type === "path" && drawn.has(el.id)) {
      const [, , w, h] = el.viewBox;
      const sx = el.frame.width / w;
      const sy = el.frame.height / h;
      if (Math.abs(sx - 1) > 0.01 || Math.abs(sy - 1) > 0.01)
        issues.push({
          code: "APPROXIMATED_FEATURE",
          severity: "warning",
          elementId: el.id,
          message: `Draw is exact only when the path's viewBox matches its frame. This path stretches a ${w} × ${h} viewBox into a ${el.frame.width} × ${el.frame.height} frame, so the stroke can draw in broken segments.`,
          suggestion: `Set the viewBox to [0, 0, ${el.frame.width}, ${el.frame.height}] and write the path data in those units.`,
        });
    }
  const control = project.elements.find((el) => el.behavior);
  if (control && !["vanilla-css-waapi-js", "react-css-waapi-ts"].includes(targetId(options)))
    issues.push({
      code: "UNSUPPORTED_FEATURE",
      severity: "error",
      elementId: control.id,
      message: "Native control behaviors require a JavaScript controller.",
      suggestion: "Choose Vanilla CSS WAAPI JS or React CSS WAAPI TS.",
    });
  const hostScript = target.framework.runtime !== "module";
  for (const t of project.timelines)
    if (
      target.engine.info.capabilities.repeat === "native" &&
      t.playback &&
      t.playback.plays > 1 &&
      passDuration(t, project) > 0 &&
      timelineDuration(t, project) > 5000
    )
      issues.push({
        code: "UNSUPPORTED_FEATURE",
        severity: "error",
        timelineId: t.id,
        message: "Repeats over five seconds require accessible pause and replay controls.",
        suggestion: "Shorten the sequence to five seconds or less.",
      });
  const requiresScript = Boolean(control) || hostScript || target.engine.script(project);
  if (constraints.noScript && requiresScript) {
    const interaction = project.timelines.find((t) => t.trigger.type !== "load");
    const trigger = interaction?.trigger;
    issues.push({
      code: "SCRIPT_REQUIRED",
      severity: "error",
      message: hostScript
        ? "This framework needs JavaScript to mount."
        : !target.engine.scriptOnlyForTriggers
          ? "This engine needs JavaScript."
          : "Triggered CSS timelines need JavaScript.",
      suggestion: "Allow JavaScript or use load-only CSS keyframes with Vanilla or Astro.",
      ...(target.engine.scriptOnlyForTriggers &&
        !hostScript &&
        interaction && {
          timelineId: interaction.id,
          ...(trigger && "target" in trigger && { elementId: trigger.target }),
        }),
    });
  }
  const visible = new Set([...project.elements, ...project.timelines].map((item) => item.id));
  const sampled = new Set<string>();
  for (const { tracks } of project.timelines)
    for (const track of tracks) {
      if (track.property === "along") sampled.add("pathFollowing");
      if (target.engine.samplesSprings && track.keyframes.some((k) => isSpring(k.ease)))
        sampled.add("spring");
    }
  const report: ExportReport = {
    version: 1,
    targetId: targetId(options),
    decision: issues.some((i) => i.severity === "error")
      ? "block"
      : issues.length
        ? "review"
        : "allow",
    requiresScript,
    triggers: [...new Set(project.timelines.map((t) => t.trigger.type))],
    sampled: [...sampled],
    install: installPackages(target, { buildFree: target.framework.buildFree?.(target) ?? false }),
    omittedIds: [...input.elements, ...input.timelines]
      .filter((item) => !visible.has(item.id))
      .map((item) => item.id),
    issues,
  };
  return { project, leftOut, target, report, compatibility };
}

/** Static requirements of the visible project, not a browser parity measurement. */
export function analyzeExport(
  project: Project,
  options: ExportOptions,
  constraints?: ExportConstraints,
): ExportReport {
  return prepareExport(project, options, constraints).report;
}
