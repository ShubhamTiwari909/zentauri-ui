export { attachControl, mountBehavior } from "./behavior";
import type { EngineInfo } from "./capabilities";

export {
  checkCompatibility,
  repeatIssue,
  type CompatibilityIssue,
  type EngineCapabilities,
  type EngineInfo,
  type Support,
} from "./capabilities";
export {
  GSAP_PROPERTY,
  planGsapTimeline,
  type GsapEase,
  type GsapPlan,
  type GsapSet,
  type GsapTimelinePlan,
  type GsapTween,
  type GsapValue,
  type PlanLabel,
  GSAP_EASE_PRECISION,
} from "./gsap/plan";
export {
  applyGsapSets,
  buildGsapTimeline,
  createGsapPlayer,
  type GsapPlayerOptions,
} from "./gsap/player";
export {
  MOTION_PROPERTY,
  parseColor,
  planMotionSequence,
  srgbMixer,
  type MotionEase,
  type MotionPlan,
  type MotionTimelinePlan,
  type MotionTrack,
} from "./motion/plan";
export {
  planWaapi,
  WAAPI_PROPERTY,
  WAAPI_VARIABLES,
  waapiEasing,
  type WaapiAnimationPlan,
  type WaapiKeyframe,
  type WaapiPlan,
  type WaapiTimelinePlan,
} from "./waapi/plan";
export {
  buildWaapiAnimations,
  createWaapiPlayer,
  registerWaapiVariables,
  type WaapiPlayerOptions,
} from "./waapi/player";
export {
  activeMotionTimeline,
  buildMotionSequence,
  createMotionPlayer,
  type MotionPlayerOptions,
} from "./motion/player";

/**
 * GSAP plays everything as written: presets are reproduced with CustomEase, springs run as a
 * function ease from the reference's own closed-form spring, and stagger uses explicit delays.
 */
export const GSAP_ENGINE: EngineInfo = {
  id: "gsap",
  name: "GSAP",
  packages: [{ name: "gsap", version: "3.15.1" }],
  capabilities: {
    keyframes: "native",
    cubicBezier: "native",
    colors: "native",
    transforms: "native",
    spring: "native",
    stagger: "native",
    triggers: "native",
    scroll: "native",
    filters: "native",
    morph: "native",
    effects: "native",
    draw: "native",
    splitText: "native",
    pathFollowing: "native",
  },
};

/**
 * Motion plays everything as written: eases are passed as explicit cubic-beziers or as the
 * reference's spring function, colour tracks use an sRGB mixer so they blend like the reference
 * instead of in linear light, and stagger uses Motion's own stagger(), which shares our rule.
 */
export const MOTION_ENGINE: EngineInfo = {
  id: "motion",
  name: "Motion",
  packages: [{ name: "motion", version: "15.0.1" }],
  capabilities: {
    keyframes: "native",
    cubicBezier: "native",
    colors: "native",
    transforms: "native",
    spring: "native",
    stagger: "native",
    triggers: "native",
    scroll: "native",
    filters: "native",
    morph: "native",
    effects: "native",
    draw: "native",
    splitText: "native",
    pathFollowing: "native",
  },
};

/**
 * The Web Animations API (ADR 0022): the browser's own animation engine, with no library. Eases
 * are CSS cubic-bezier() curves, springs are linear() curves sampled from the reference's spring,
 * and stagger is a delay per child. Hover, click, scroll and in view take a little script.
 */
export const WAAPI_ENGINE: EngineInfo = {
  id: "waapi",
  name: "Web Animations",
  packages: [],
  capabilities: {
    repeat: "native",
    keyframes: "native",
    cubicBezier: "native",
    colors: "native",
    transforms: "native",
    spring: "native",
    stagger: "native",
    triggers: "native",
    scroll: "native",
    filters: "native",
    morph: "native",
    effects: "native",
    draw: "native",
    splitText: "native",
    pathFollowing: "native",
  },
};

/**
 * CSS keyframes (ADR 0023): the Web Animations plan written as a stylesheet. Load timelines need
 * no script; a small one plays hover, click, scroll and in-view timelines.
 */
export const KEYFRAMES_ENGINE: EngineInfo = {
  id: "keyframes",
  name: "CSS keyframes",
  packages: [],
  capabilities: { ...WAAPI_ENGINE.capabilities, repeat: "none" },
};

export const ENGINES = {
  gsap: GSAP_ENGINE,
  motion: MOTION_ENGINE,
  waapi: WAAPI_ENGINE,
  keyframes: KEYFRAMES_ENGINE,
} as const;

export { depthAnimations } from "./depth";
