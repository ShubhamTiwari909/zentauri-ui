import { AnimatableProperty, AnimationPlayer, Behavior, Ease, Project, SpringParams, Stagger, Trigger, behaviorMachine } from "@motion-studio/core";
import { gsap } from "gsap";
import { AnimationSequence } from "motion";
/** This adapter is emitted into offline deliveries. Keep it closed over parameters only. */
export declare function attachControl(host: HTMLElement, config: Behavior, create: typeof behaviorMachine, validateOnly?: boolean): () => void;
export declare function mountBehavior(host: HTMLElement, config: Behavior): () => void;
/** How an engine handles a feature: as written, by an approximation, or not at all. */
type Support = "native" | "approximated" | "none";
type EngineCapabilities = {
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
type EngineInfo = {
  id: "gsap" | "motion" | "waapi" | "keyframes";
  name: string;
  /** Lowest-common-denominator description of what the engine needs at runtime. */
  packages: readonly {
    name: string;
    version: string;
  }[];
  capabilities: EngineCapabilities;
};
type CompatibilityIssue = {
  timelineId?: string;
  elementId?: string;
  trackId?: string;
  feature: keyof EngineCapabilities;
  support: Exclude<Support, "native">;
  message: string;
};
/** Report the first responsible location for each unsupported feature. */
export declare function checkCompatibility(project: Project, engine: EngineInfo): CompatibilityIssue[];
/** Check limits before allocating any repeated child animations. */
export declare function repeatIssue(project: Project, engine: EngineInfo["id"]): CompatibilityIssue | undefined;
/** Schema property → GSAP property. GSAP composes translate → rotate → scale, matching ADR 0001. */
export declare const GSAP_PROPERTY: Record<AnimatableProperty, string>;
type GsapValue = number | string;
/**
 * How finely CustomEase samples a cubic-bezier: 2 builds a 400-point lookup instead of the
 * default 200. At the default, a long move (820 px) drifts about 0.08% of its length from the
 * exact curve early in an ease-out; at 2 it stays within the parity tolerances. The editor's
 * GSAP preview and GSAP exports both use it.
 */
export declare const GSAP_EASE_PRECISION = 2;
/**
 * A named ease. A cubic-bezier becomes a CustomEase from its SVG path. A spring becomes a
 * function ease built from the same closed-form spring the reference uses, for a segment
 * `duration` seconds long.
 */
type GsapEase = {
  name: string;
  kind: "bezier";
  path: string;
} | {
  name: string;
  kind: "spring";
  spring: SpringParams;
  duration: number;
};
/** Values an element holds before its first key, set once at the start. */
type GsapSet = {
  kind: "set";
  target: string;
  vars: Record<string, GsapValue>;
};
type GsapTween = {
  kind: "tween";
  /** The element; for a staggered track, the group whose children animate. */
  target: string;
  /** The group's children animate (ids in stacking order), each delayed by its delay (seconds). */
  stagger?: {
    each: number;
    from: Stagger["from"];
    children: string[];
    delays: number[];
    /** The children are a split text's letters or words, not a group's layers (schema v6). */
    pieces: boolean;
  };
  property: string;
  from: GsapValue;
  to: GsapValue;
  /** Seconds. */
  position: number;
  /** Seconds. */
  duration: number;
  /** A named ease from the plan's list, or "none" for linear. */
  ease: string;
  /**
   * A layer following a path (schema v6): each property's evenly spaced samples, played as GSAP
   * array keyframes, straight from one to the next. `property`, `from` and `to` don't apply.
   */
  keyframes?: Record<string, number[]>;
};
/** A marker as an engine label: a name and a time in seconds. */
type PlanLabel = {
  name: string;
  at: number;
};
/** One GSAP timeline: the load timelines merged, or one interaction. */
type GsapTimelinePlan = {
  id: string;
  name: string;
  trigger: Trigger;
  /** Seconds, stagger delays included. */
  duration: number;
  tweens: GsapTween[];
  labels: PlanLabel[];
};
type GsapPlan = {
  /** Seconds: how long the load timelines run. */
  duration: number;
  eases: GsapEase[];
  sets: GsapSet[];
  /** Every load timeline, merged into one that plays on load. */
  load: GsapTimelinePlan;
  /** One paused timeline per hover or click timeline, played by its trigger. */
  interactions: GsapTimelinePlan[];
};
/**
 * The engine-neutral description of a project's GSAP timelines. The live adapter and the code
 * exporter both build from this, so preview and export can't drift apart.
 */
export declare function planGsapTimeline(input: Project): GsapPlan;
type TimelineVars = NonNullable<Parameters<typeof gsap.timeline>[0]>;
type Timeline = ReturnType<typeof gsap.timeline>;
type GsapPlayerOptions = {
  project: Project;
  /** The DOM node for an element id. Elements it can't find are skipped. */
  resolveTarget: (elementId: string) => Element | null;
  /**
   * The timeline to play: an interaction's id plays that interaction with the page's load
   * animation finished; anything else plays the load timelines.
   */
  timelineId?: string | undefined;
  loop?: boolean;
  speed?: number;
};
/** Apply each element's starting values. Outside any timeline: see buildGsapTimeline. */
export declare function applyGsapSets(plan: GsapPlan, resolveTarget: (elementId: string) => Element | null): void;
/**
 * Build one planned timeline, paused at time 0. Starting values are applied with gsap.set outside
 * the timeline (applyGsapSets): a zero-length set at time 0 inside a timeline is undone when the
 * playhead returns to exactly 0, which would break "hold the first value".
 */
export declare function buildGsapTimeline(plan: GsapPlan, timelinePlan: GsapTimelinePlan, resolveTarget: (elementId: string) => Element | null, vars?: TimelineVars): Timeline;
/**
 * The GSAP adapter's player: the shared plan built as a real GSAP timeline on real DOM nodes,
 * behind the same AnimationPlayer contract as the reference player.
 */
export declare function createGsapPlayer(options: GsapPlayerOptions): AnimationPlayer;
/** Schema property → Motion value name. Motion's independent transforms use the same names. */
export declare const MOTION_PROPERTY: Record<AnimatableProperty, string>;
/**
 * Motion's ease for a segment: "linear", explicit cubic-bezier points (never Motion's presets),
 * or a spring over a segment `duration` seconds long, passed as a function ease.
 */
type MotionEase = "linear" | readonly [number, number, number, number] | {
  spring: SpringParams;
  duration: number;
};
type MotionTrack = {
  /** The element; for a staggered track, the group whose children animate. */
  target: string;
  /** The group's children animate (ids in stacking order), delayed by Motion's stagger(). */
  stagger?: {
    each: number;
    from: Stagger["from"];
    children: string[];
    /** The children are a split text's letters or words, not a group's layers (schema v6). */
    pieces: boolean;
  };
  property: string;
  values: (number | string)[];
  /** 0–1 offsets of each value within the track's duration. */
  times: number[];
  /** One per segment: ease[i] shapes values[i] → values[i + 1]. */
  ease: MotionEase[];
  /** Seconds from the start of the timeline to the track's last key. */
  duration: number;
  color: boolean;
};
/** One Motion sequence: the load timelines merged, or one interaction. */
type MotionTimelinePlan = {
  id: string;
  name: string;
  trigger: Trigger;
  /** Seconds, stagger delays included. */
  duration: number;
  tracks: MotionTrack[];
  /** Timeline markers, as Motion sequence labels. */
  labels: PlanLabel[];
};
type MotionPlan = {
  /** Seconds: how long the load timelines run. */
  duration: number;
  load: MotionTimelinePlan;
  interactions: MotionTimelinePlan[];
  /** True when any track animates a colour, so callers include the sRGB mixer. */
  usesColor: boolean;
  /** True when any segment eases with a spring, so callers include the spring function. */
  usesSpring: boolean;
};
/**
 * The engine-neutral description of a project's Motion sequences. Every track starts at time 0:
 * a track whose first key is later holds its first value until then, so "before the first key,
 * hold the first value" (ADR 0002) needs no delays. A staggered track targets the group's
 * children with stagger() as their delay. The live adapter and the exporters build from this plan.
 */
export declare function planMotionSequence(input: Project): MotionPlan;
/** Parse #rgb, #rrggbb, #rrggbbaa, rgb() or rgba() into 0–255 channels and 0–1 alpha. */
export declare function parseColor(value: string): [number, number, number, number];
/**
 * Motion mixes colours in linear light by default; the reference mixes gamma-encoded sRGB
 * (ADR 0001). This mixer, passed as Motion's `mixer` transition option, makes them match.
 */
export declare function srgbMixer(from: unknown, to: unknown): ((progress: number) => string) | undefined;
/**
 * The Web Animations API adapter (ADR 0022): every track is one `element.animate()` on the
 * browser's own animation engine, with no library. This plan describes those animations once;
 * the live player builds them on DOM nodes and the exporters print them as code.
 */
/** Schema property → the CSS property a keyframe sets, as element.animate() names it. */
export declare const WAAPI_PROPERTY: Record<AnimatableProperty, string>;
/**
 * CSS variables the animations set. Registered (CSS.registerProperty), a variable interpolates
 * as a number instead of flipping half-way, and `--ms-draw` passes down to the layer's <path>.
 */
export declare const WAAPI_VARIABLES: readonly [{
  readonly name: "--ms-draw";
  readonly initialValue: "1";
  readonly inherits: true;
}, ...({
  name: "--ms-radius" | "--ms-center-x" | "--ms-center-y" | "--ms-wipe" | "--ms-corner" | "--ms-stroke-width" | "--ms-contrast" | "--ms-polygon" | "--ms-gradient" | "--ms-shadow";
  initialValue: string;
  inherits: boolean;
} | {
  name: "--ms-blur" | "--ms-brightness" | "--ms-saturate" | "--ms-grayscale";
  initialValue: string;
  inherits: boolean;
})[]];
type WaapiKeyframe = {
  offset: number;
  value: string | number;
  easing: string;
};
type WaapiAnimationPlan = {
  /** The track it plays; a staggered track's children share it. */
  track: string;
  /** The layer, or a staggered group's layer or split text's piece. */
  target: string;
  /** Animate the <path> inside the layer (a shape), not the layer. */
  path: boolean;
  /** The keyframe property, as element.animate() names it: "translate", "--ms-draw", "d"… */
  property: string;
  /** X and Y add their translations together; everything else replaces. */
  composite: "replace" | "add";
  keyframes: WaapiKeyframe[];
  /** Milliseconds before the first key: a stagger delay. */
  delay: number;
  /** Milliseconds from the first key to the last. */
  duration: number;
};
type WaapiTimelinePlan = {
  id: string;
  name: string;
  trigger: Trigger;
  /** Milliseconds, stagger delays included: every animation is padded to it (endDelay). */
  duration: number;
  animations: WaapiAnimationPlan[];
  labels: PlanLabel[];
};
type WaapiPlan = {
  /** Milliseconds the load timelines run. */
  duration: number;
  load: WaapiTimelinePlan;
  interactions: WaapiTimelinePlan[];
};
/**
 * A segment's easing as CSS: linear, cubic-bezier() for presets and custom curves, or for a
 * spring, linear() through points sampled from core's closed-form spring over the segment.
 */
export declare function waapiEasing(ease: Ease | undefined, segmentMs: number): string;
/**
 * The engine-neutral description of a project's animations. Each track starts at its timeline's
 * time 0 and holds its first value until its first key (ADR 0002); a staggered track becomes one
 * animation per child, delayed in turn.
 */
export declare function planWaapi(input: Project): WaapiPlan;
type WaapiPlayerOptions = {
  project: Project;
  /** The DOM node for an element id. Elements it can't find are skipped. */
  resolveTarget: (elementId: string) => Element | null;
  /**
   * The timeline to play: an interaction's id plays that interaction with the page's load
   * animation finished; anything else plays the load timelines.
   */
  timelineId?: string | undefined;
  loop?: boolean;
  speed?: number;
};
/** Register the animated CSS variables, once per document, so they interpolate. */
export declare function registerWaapiVariables(css: {
  registerProperty?: (definition: PropertyDefinition) => void;
}): void;
/**
 * One planned timeline's animations on DOM nodes, paused. Each is padded to the timeline's
 * duration (endDelay), so setting the same currentTime on all of them seeks the timeline.
 */
export declare function buildWaapiAnimations(timeline: WaapiTimelinePlan, resolveTarget: (elementId: string) => Element | null): Animation[];
/**
 * The Web Animations adapter's player: the shared plan as the browser's own animations on real
 * DOM nodes, behind the same AnimationPlayer contract as the reference player. Every animation
 * stays paused and a frame loop sets their time, so seeking, speed and looping are exact. The
 * animations write no inline styles: cancelling them leaves the nodes as they were.
 */
export declare function createWaapiPlayer(options: WaapiPlayerOptions): AnimationPlayer;
type MotionPlayerOptions = {
  project: Project;
  /** The DOM node for an element id. Elements it can't find are skipped. */
  resolveTarget: (elementId: string) => Element | null;
  /**
   * The timeline to play: an interaction's id plays that interaction with the page's load
   * animation finished; anything else plays the load timelines.
   */
  timelineId?: string | undefined;
  loop?: boolean;
  speed?: number;
};
/** One planned timeline as a Motion sequence: one segment per track, all starting at 0. */
export declare function buildMotionSequence(timeline: MotionTimelinePlan, resolveTarget: (elementId: string) => Element | null): AnimationSequence;
/** The timeline a player drives: the chosen interaction, or the load timelines. */
export declare const activeMotionTimeline: (plan: MotionPlan, timelineId: string | undefined) => MotionTimelinePlan;
/**
 * The Motion adapter's player: the shared plan run as a Motion timeline on real DOM nodes,
 * behind the same AnimationPlayer contract as the reference player.
 */
export declare function createMotionPlayer(options: MotionPlayerOptions): AnimationPlayer;
/** Transform lists stay compatible across endpoints, so WAAPI interpolates the same scalars. */
export declare function depthAnimations(project: Project): {
  id: string | null;
  frames: {
    transform?: string;
    visibility?: string;
    offset?: number;
    easing?: string;
  }[];
}[];
/**
 * GSAP plays everything as written: presets are reproduced with CustomEase, springs run as a
 * function ease from the reference's own closed-form spring, and stagger uses explicit delays.
 */
export declare const GSAP_ENGINE: EngineInfo;
/**
 * Motion plays everything as written: eases are passed as explicit cubic-beziers or as the
 * reference's spring function, colour tracks use an sRGB mixer so they blend like the reference
 * instead of in linear light, and stagger uses Motion's own stagger(), which shares our rule.
 */
export declare const MOTION_ENGINE: EngineInfo;
/**
 * The Web Animations API (ADR 0022): the browser's own animation engine, with no library. Eases
 * are CSS cubic-bezier() curves, springs are linear() curves sampled from the reference's spring,
 * and stagger is a delay per child. Hover, click, scroll and in view take a little script.
 */
export declare const WAAPI_ENGINE: EngineInfo;
/**
 * CSS keyframes (ADR 0023): the Web Animations plan written as a stylesheet. Load timelines need
 * no script; a small one plays hover, click, scroll and in-view timelines.
 */
export declare const KEYFRAMES_ENGINE: EngineInfo;
export declare const ENGINES: {
  readonly gsap: EngineInfo;
  readonly motion: EngineInfo;
  readonly waapi: EngineInfo;
  readonly keyframes: EngineInfo;
};
export type { CompatibilityIssue, EngineCapabilities, EngineInfo, GsapEase, GsapPlan, GsapPlayerOptions, GsapSet, GsapTimelinePlan, GsapTween, GsapValue, MotionEase, MotionPlan, MotionPlayerOptions, MotionTimelinePlan, MotionTrack, PlanLabel, Support, WaapiAnimationPlan, WaapiKeyframe, WaapiPlan, WaapiPlayerOptions, WaapiTimelinePlan };