import {
  isEffect,
  passDuration,
  staggerChildren,
  isFilterProperty,
  isSpring,
  type Project,
} from "@motion-studio/core";

/** How an engine handles a feature: as written, by an approximation, or not at all. */
export type Support = "native" | "approximated" | "none";

export type EngineCapabilities = {
  repeat?: Support;
  keyframes: Support;
  cubicBezier: Support;
  colors: Support;
  transforms: Support;
  spring: Support;
  stagger: Support;
  /** Hover, click and in-view timelines. */
  triggers: Support;
  scroll: Support;
  effects?: Support;
  filters?: Support;
  morph?: Support;
  draw?: Support;
  splitText?: Support;
  pathFollowing?: Support;
};

export type EngineInfo = {
  id: "gsap" | "motion" | "waapi" | "keyframes";
  name: string;
  /** Lowest-common-denominator description of what the engine needs at runtime. */
  packages: readonly { name: string; version: string }[];
  capabilities: EngineCapabilities;
};

export type CompatibilityIssue = {
  timelineId?: string;
  elementId?: string;
  trackId?: string;
  feature: keyof EngineCapabilities;
  support: Exclude<Support, "native">;
  message: string;
};

/** Report the first responsible location for each unsupported feature. */
export function checkCompatibility(project: Project, engine: EngineInfo): CompatibilityIssue[] {
  const issues: CompatibilityIssue[] = [];
  const seen = new Set<keyof EngineCapabilities>();
  const repeat = checkRepeats(project, engine.capabilities.repeat === "native");
  if (repeat) issues.push(repeat);
  for (const { id: timelineId, trigger, tracks } of project.timelines) {
    const use = (feature: keyof EngineCapabilities, elementId?: string, trackId?: string) => {
      if (seen.has(feature)) return;
      seen.add(feature);
      const support = engine.capabilities[feature] ?? "none";
      if (support === "native") return;
      issues.push({
        feature,
        support,
        timelineId,
        ...(elementId && { elementId }),
        ...(trackId && { trackId }),
        message:
          support === "none"
            ? `${engine.name} can't play ${feature}; export is blocked.`
            : `${engine.name} approximates ${feature}; motion may differ slightly from the preview.`,
      });
    };
    if (trigger.type !== "load") {
      use(
        trigger.type === "scroll" || trigger.type === "pin" ? "scroll" : "triggers",
        "target" in trigger ? trigger.target : undefined,
      );
    }
    for (const { id, target, keyframes, property, stagger } of tracks) {
      use("keyframes", target, id);
      for (const { ease } of keyframes) {
        if (ease && ease !== "linear") use(isSpring(ease) ? "spring" : "cubicBezier", target, id);
      }
      if (stagger) use("stagger", target, id);
      if (stagger?.by) use("splitText", target, id);
      if (isEffect(property)) use("effects", target, id);
      if (isFilterProperty(property)) use("filters", target, id);
      if (property === "backgroundColor") use("colors", target, id);
      if (property === "shape") use("morph", target, id);
      if (property === "draw") use("draw", target, id);
      if (property === "along") use("pathFollowing", target, id);
      if (["x", "y", "scale", "rotate"].includes(property)) use("transforms", target, id);
    }
  }
  return issues;
}

/** Check limits before allocating any repeated child animations. */
export function repeatIssue(
  project: Project,
  engine: EngineInfo["id"],
): CompatibilityIssue | undefined {
  return checkRepeats(project, engine === "waapi");
}
function checkRepeats(project: Project, supported: boolean): CompatibilityIssue | undefined {
  let frames = 0;
  for (const timeline of project.timelines) {
    const { id: timelineId, tracks, playback } = timeline;
    if (playback && playback.plays > 1) {
      frames += tracks.reduce(
        (sum, t) =>
          sum +
          (t.keyframes.length + 5) *
            playback.plays *
            (t.stagger ? staggerChildren(project, t.target).length : 1),
        0,
      );
      const reason = !supported
        ? "Finite repeats require Web Animations."
        : playback.direction === "alternate" &&
            playback.plays % 2 === 0 &&
            tracks.some(
              (t) =>
                ["opacity", "scale"].includes(t.property) &&
                t.keyframes[0]?.v === 0 &&
                t.keyframes.some((k) => k.v !== 0),
            )
          ? "This alternate entrance ends hidden. Use an odd play count or a visible initial pose."
          : !passDuration(timeline, project)
            ? "A repeated pass must have visible duration."
            : timeline.markers.some((m) => m.t > passDuration(timeline, project))
              ? "Move markers inside the repeated pass before exporting."
              : frames > 50000
                ? "Repeated animation exceeds 50,000 expanded keys."
                : tracks.some((t) => !["x", "y", "opacity", "rotate", "scale"].includes(t.property))
                  ? "Repeated delivery supports transforms and opacity only."
                  : null;
      if (reason) return { feature: "repeat", timelineId, support: "none", message: reason };
    }
  }
  return undefined;
}
