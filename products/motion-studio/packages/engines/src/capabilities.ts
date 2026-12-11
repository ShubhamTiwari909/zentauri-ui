import { isSpring, type Project } from "@motion-studio/core";

/** How an engine handles a feature: as written, by an approximation, or not at all. */
export type Support = "native" | "approximated" | "none";

export type EngineCapabilities = {
  keyframes: Support;
  cubicBezier: Support;
  colors: Support;
  transforms: Support;
  spring: Support;
  stagger: Support;
  /** Hover and click timelines. */
  triggers: Support;
  scroll: Support;
};

export type EngineInfo = {
  id: "gsap" | "motion" | "waapi" | "keyframes";
  name: string;
  /** Lowest-common-denominator description of what the engine needs at runtime. */
  packages: readonly { name: string; version: string }[];
  capabilities: EngineCapabilities;
};

export type CompatibilityIssue = {
  feature: keyof EngineCapabilities;
  support: Exclude<Support, "native">;
  message: string;
};

/**
 * Features a project uses that an engine can't express exactly. Scroll triggers arrive later and
 * add their check here.
 */
export function checkCompatibility(project: Project, engine: EngineInfo): CompatibilityIssue[] {
  const issues: CompatibilityIssue[] = [];
  const tracks = project.timelines.flatMap((timeline) => timeline.tracks);
  const uses = {
    keyframes: tracks.length > 0,
    cubicBezier: tracks.some((track) =>
      track.keyframes.some((key) => key.ease && key.ease !== "linear" && !isSpring(key.ease)),
    ),
    spring: tracks.some((track) => track.keyframes.some((key) => isSpring(key.ease))),
    stagger: tracks.some((track) => track.stagger !== undefined),
    triggers: project.timelines.some((timeline) => timeline.trigger.type !== "load"),
    colors: tracks.some((track) => track.property === "backgroundColor"),
    transforms: tracks.some((track) => ["x", "y", "scale", "rotate"].includes(track.property)),
  } satisfies Partial<Record<keyof EngineCapabilities, boolean>>;

  for (const [feature, used] of Object.entries(uses) as [keyof typeof uses, boolean][]) {
    const support = engine.capabilities[feature];
    if (!used || support === "native") continue;
    issues.push({
      feature,
      support,
      message:
        support === "none"
          ? `${engine.name} can't play ${feature}; export is blocked.`
          : `${engine.name} approximates ${feature}; motion may differ slightly from the preview.`,
    });
  }
  return issues;
}
