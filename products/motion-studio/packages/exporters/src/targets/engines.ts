import { GSAP_ENGINE, KEYFRAMES_ENGINE, MOTION_ENGINE, WAAPI_ENGINE } from "@motion-studio/engines";
import { gsapModule, keyframesModule, motionModule, waapiModule } from "../animation";
import { keyframesNeedScript, keyframesStylesheet } from "../keyframes-code";
import { scrolls } from "../css";
import { GSAP_CDN } from "../gsap-code";
import { MOTION_CDN } from "../motion-code";
import {
  reactGsapComponent,
  reactKeyframesComponent,
  reactMotionComponent,
  reactWaapiComponent,
} from "../react";
import { VERSIONS } from "../versions";
import type { EngineAdapter } from "./types";

/** GSAP (ADR 0003): CustomEase curves, gsap.context cleanup, ScrollTrigger for scroll. */
export const gsap: EngineAdapter = {
  id: "gsap",
  name: "GSAP",
  label: `GSAP ${VERSIONS.gsap}`,
  info: GSAP_ENGINE,
  startingState: false,
  // React exports run it through @gsap/react's useGSAP.
  packages: (runtime) => (runtime === "react" ? ["gsap", "@gsap/react"] : ["gsap"]),
  importMap: (project) => ({
    gsap: `${GSAP_CDN}/index.js`,
    "gsap/CustomEase": `${GSAP_CDN}/CustomEase.js`,
    ...(scrolls(project) && { "gsap/ScrollTrigger": `${GSAP_CDN}/ScrollTrigger.js` }),
  }),
  module: (project, ts) => gsapModule(project, ts),
  mountModule: (project, ts) => gsapModule(project, ts, true),
  component: reactGsapComponent,
  stylesheet: () => null,
  script: () => true,
  cleanup: (runtime, interactive) =>
    runtime === "react"
      ? interactive
        ? "It starts when the component mounts. On unmount, `useGSAP` reverts every style it set and its listeners are removed."
        : "It plays when the component mounts; `useGSAP` reverts every style it set on unmount."
      : runtime === "mount"
        ? interactive
          ? "It starts when the component mounts. On unmount it stops every timeline, removes its listeners and removes every style it set."
          : "It plays when the component mounts, and on unmount stops and removes every style it set."
        : interactive
          ? "`destroy()` stops every timeline, removes its listeners and removes every style it set."
          : "It plays once on load. `destroy()` stops it and removes every style it set.",
};

/**
 * Motion (ADR 0004): explicit beziers and an sRGB colour mixer. It can't set values before its
 * first frame, so the stylesheet holds each element's first keyframe.
 */
export const motion: EngineAdapter = {
  id: "motion",
  name: "Motion",
  label: `Motion ${VERSIONS.motion}`,
  info: MOTION_ENGINE,
  startingState: true,
  packages: () => ["motion"],
  importMap: () => ({ motion: MOTION_CDN }),
  module: (project, ts) => motionModule(project, ts),
  mountModule: (project, ts) => motionModule(project, ts, true),
  component: reactMotionComponent,
  stylesheet: () => null,
  script: () => true,
  cleanup: (runtime, interactive) =>
    runtime === "react"
      ? interactive
        ? "It starts when the component mounts, and stops and removes its listeners on unmount."
        : "It plays when the component mounts and stops on unmount."
      : runtime === "mount"
        ? interactive
          ? "It starts when the component mounts. On unmount it stops every timeline, removes its listeners and returns elements to their starting state."
          : "It plays when the component mounts, and on unmount stops and returns elements to their starting state."
        : interactive
          ? "`destroy()` stops every timeline, removes its listeners and returns elements to their starting state."
          : "It plays once on load. `destroy()` stops it and returns elements to their starting state.",
};

/**
 * The Web Animations API (ADR 0022): the browser's own animations, with nothing to install. A
 * cancelled animation leaves nothing behind, so stopping returns elements to their own styles.
 */
export const waapi: EngineAdapter = {
  id: "waapi",
  name: "Web Animations",
  label: "the Web Animations API",
  info: WAAPI_ENGINE,
  samplesSprings: true,
  startingState: false,
  packages: () => [],
  importMap: () => ({}),
  module: (project, ts) => waapiModule(project, ts),
  mountModule: (project, ts) => waapiModule(project, ts, true),
  component: reactWaapiComponent,
  stylesheet: () => null,
  script: () => true,
  cleanup: (runtime, interactive) =>
    runtime === "module"
      ? interactive
        ? "`destroy()` stops every timeline and removes its listeners, and the elements go back to their own styles."
        : "It plays once on load. `destroy()` stops it, and the elements go back to their own styles."
      : interactive
        ? "It starts when the component mounts. On unmount it stops every timeline and removes its listeners."
        : "It plays when the component mounts and stops on unmount.",
};

/**
 * CSS keyframes (ADR 0023): the animation is a stylesheet the browser plays with no script. A
 * small script plays hover, click, scroll and in-view timelines, and only a project with them
 * gets one. Nothing to install.
 */
export const keyframes: EngineAdapter = {
  id: "keyframes",
  name: "CSS keyframes",
  label: "CSS keyframes",
  info: KEYFRAMES_ENGINE,
  samplesSprings: true,
  scriptOnlyForTriggers: true,
  startingState: false,
  packages: () => [],
  importMap: () => ({}),
  module: (project, ts) => keyframesModule(project, ts),
  mountModule: (project, ts) => keyframesModule(project, ts, true),
  component: reactKeyframesComponent,
  stylesheet: (project) => keyframesStylesheet(project),
  script: (project) => keyframesNeedScript(project),
  cleanup: (runtime, interactive) =>
    interactive
      ? runtime === "module"
        ? "Its stylesheet plays it; the script plays the triggered timelines, and `destroy()` removes their listeners."
        : "Its stylesheet plays it; when the component mounts, a script plays the triggered timelines, and removes their listeners on unmount."
      : "Its stylesheet plays it once on load, with no script.",
};
