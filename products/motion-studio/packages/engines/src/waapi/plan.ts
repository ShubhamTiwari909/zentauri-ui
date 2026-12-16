import {
  passDuration,
  markerTimes,
  EFFECT_VARS,
  FILTER_VARS,
  isInteractive,
  isSpring,
  mixColor,
  PRESET_CURVES,
  PROPERTIES,
  resolveEase,
  resolveForPlayback,
  springEasing,
  staggerChildren,
  staggerDelays,
  type AnimatableProperty,
  type Ease,
  type Project,
  type Timeline,
  type Trigger,
} from "@motion-studio/core";
import { repeatIssue } from "../capabilities";
import { repeatAnimation } from "../timing/repeat";
import type { PlanLabel } from "../gsap/plan";

/**
 * The Web Animations API adapter (ADR 0022): every track is one `element.animate()` on the
 * browser's own animation engine, with no library. This plan describes those animations once;
 * the live player builds them on DOM nodes and the exporters print them as code.
 */

/** Schema property → the CSS property a keyframe sets, as element.animate() names it. */
export const WAAPI_PROPERTY: Record<AnimatableProperty, string> = {
  opacity: "opacity",
  // X and Y each animate `translate`, added together (composite "add"); the browser applies
  // translate, rotate and scale in the schema's order (TRANSFORM_ORDER).
  x: "translate",
  y: "translate",
  rotate: "rotate",
  scale: "scale",
  backgroundColor: "backgroundColor",
  draw: "--ms-draw",
  // A path's outline is the CSS `d` property of the <path> inside the layer.
  shape: "d",
  ...EFFECT_VARS,
  ...FILTER_VARS,
  // Following a path plays as X, Y and Rotate: playback bakes it before planning.
  along: "--ms-along",
};

/**
 * CSS variables the animations set. Registered (CSS.registerProperty), a variable interpolates
 * as a number instead of flipping half-way, and `--ms-draw` passes down to the layer's <path>.
 */
export const WAAPI_VARIABLES = [
  { name: "--ms-draw", initialValue: "1", inherits: true },
  ...Object.entries(EFFECT_VARS).map(([key, name]) => ({
    name,
    initialValue: String(PROPERTIES[key as keyof typeof EFFECT_VARS].default),
    inherits: key === "strokeWidth",
  })),
  ...(Object.keys(FILTER_VARS) as (keyof typeof FILTER_VARS)[]).map((property) => ({
    name: FILTER_VARS[property],
    initialValue: String(PROPERTIES[property].default),
    inherits: false,
  })),
] as const;

export type WaapiKeyframe = { offset: number; value: string | number; easing: string };

export type WaapiAnimationPlan = {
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

export type WaapiTimelinePlan = {
  id: string;
  name: string;
  trigger: Trigger;
  /** Milliseconds, stagger delays included: every animation is padded to it (endDelay). */
  duration: number;
  animations: WaapiAnimationPlan[];
  labels: PlanLabel[];
};

export type WaapiPlan = {
  /** Milliseconds the load timelines run. */
  duration: number;
  load: WaapiTimelinePlan;
  interactions: WaapiTimelinePlan[];
};

const round = (value: number, places = 6) => Number(value.toFixed(places));

/**
 * How finely a spring's linear() curve is sampled: a point every 8 ms of the segment, at least 32
 * and at most 240, which keeps it within the parity tolerances of the spring at every moment.
 */
const springPoints = (segmentMs: number) => Math.min(240, Math.max(32, Math.ceil(segmentMs / 8)));

/**
 * The browser blends colours in gamma-encoded sRGB, as the reference does (ADR 0001), but with
 * premultiplied alpha, which differs across a semi-transparent colour. So a segment between two
 * opaque colours is one keyframe with its easing, and any other is split into steps, one every
 * 10 ms (at least 12, at most 120), each mixed by the reference at its eased progress.
 */
const colorSteps = (segmentMs: number) => Math.min(120, Math.max(12, Math.ceil(segmentMs / 10)));

/**
 * A segment's easing as CSS: linear, cubic-bezier() for presets and custom curves, or for a
 * spring, linear() through points sampled from core's closed-form spring over the segment.
 */
export function waapiEasing(ease: Ease | undefined, segmentMs: number): string {
  if (ease === undefined || ease === "linear") return "linear";
  if (isSpring(ease)) {
    const curve = springEasing(ease, segmentMs / 1000);
    const count = springPoints(segmentMs);
    const points = Array.from({ length: count + 1 }, (_, i) => round(curve(i / count), 5));
    return `linear(${points.join(", ")})`;
  }
  const [x1, y1, x2, y2] = typeof ease === "string" ? PRESET_CURVES[ease] : ease;
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`;
}

/** A key's value as the CSS the property takes. */
function cssValue(property: AnimatableProperty, value: number | string): string | number {
  switch (property) {
    case "x":
      return `${value}px 0px`;
    case "y":
      return `0px ${value}px`;
    case "rotate":
      return `${value}deg`;
    case "shape":
      return `path(${JSON.stringify(value)})`;
    default:
      return value;
  }
}

const opaque = (hex: string) => hex.length !== 9 || hex.slice(7).toLowerCase() === "ff";

/** A colour track's keyframes: opaque segments as they are, the rest in steps the reference mixed. */
function colorKeyframes(
  keys: { t: number; v: number | string; ease?: Ease | undefined }[],
  span: number,
): WaapiKeyframe[] {
  const frames: WaapiKeyframe[] = [];
  const add = (t: number, value: string, easing = "linear") =>
    frames.push({ offset: round(t / span), value, easing });
  if (keys[0]!.t > 0) add(0, String(keys[0]!.v));
  keys.forEach((key, i) => {
    const next = keys[i + 1];
    if (!next) return add(key.t, String(key.v));
    if (opaque(String(key.v)) && opaque(String(next.v))) {
      return add(key.t, String(key.v), waapiEasing(key.ease, next.t - key.t));
    }
    const ease = resolveEase(key.ease, next.t - key.t);
    const steps = colorSteps(next.t - key.t);
    for (let step = 0; step < steps; step++) {
      const progress = step / steps;
      add(
        key.t + (next.t - key.t) * progress,
        mixColor(String(key.v), String(next.v), ease(progress)),
      );
    }
  });
  if (frames.length === 1) add(span, frames[0]!.value as string);
  return frames;
}

/**
 * The engine-neutral description of a project's animations. Each track starts at its timeline's
 * time 0 and holds its first value until its first key (ADR 0002); a staggered track becomes one
 * animation per child, delayed in turn.
 */
export function planWaapi(input: Project): WaapiPlan {
  const blocked = repeatIssue(input, "waapi");
  if (blocked) throw Error(blocked.message);
  const project = resolveForPlayback(input);

  const planTimelines = (
    id: string,
    name: string,
    trigger: Trigger,
    timelines: Timeline[],
  ): WaapiTimelinePlan => {
    const animations: WaapiAnimationPlan[] = [];
    for (const timeline of timelines) {
      const p = timeline.playback;
      const start = animations.length;
      for (const track of timeline.tracks) {
        const keys = track.keyframes;
        const points = keys.map((key, i) => ({
          t: key.t,
          v: key.v,
          easing: waapiEasing(key.ease, (keys[i + 1]?.t ?? key.t) - key.t),
        }));
        if (points[0]!.t > 0) points.unshift({ t: 0, v: points[0]!.v, easing: "linear" });
        // A single key at 0 still needs a span to hold its value over.
        if (points.length === 1) points.push({ ...points[0]!, t: 1 });
        const span = Math.max(1, points.at(-1)!.t);
        const keyframes =
          track.property === "backgroundColor"
            ? colorKeyframes(keys, span)
            : points.map((point, i) => ({
                offset: p && p.plays > 1 ? point.t / span : round(point.t / span),
                value: cssValue(track.property, point.v),
                // The last key's easing shapes nothing.
                easing: i === points.length - 1 ? "linear" : point.easing,
              }));
        const children = track.stagger ? staggerChildren(project, track.target) : [track.target];
        const delays = track.stagger
          ? staggerDelays(track.stagger, children.length)
          : children.map(() => 0);
        children.forEach((child, i) =>
          animations.push({
            track: track.id,
            target: child,
            path: track.property === "shape",
            property: WAAPI_PROPERTY[track.property],
            composite: track.property === "x" || track.property === "y" ? "add" : "replace",
            keyframes,
            delay: round(delays[i]!, 3),
            duration: span,
          }),
        );
      }
      if (p && p.plays > 1) {
        const d = passDuration(timeline, project);
        for (let i = start; i < animations.length; i++)
          animations[i] = repeatAnimation(animations[i]!, d, p);
      }
    }
    return {
      id,
      name,
      trigger,
      duration: Math.max(0, ...animations.map((a) => a.delay + a.duration)),
      animations,
      labels: timelines
        .flatMap((timeline) =>
          timeline.playback && timeline.playback.plays > 1
            ? timeline.markers.flatMap((m) =>
                markerTimes(m.t, passDuration(timeline, project), timeline.playback!).map((t) => ({
                  ...m,
                  t,
                })),
              )
            : timeline.markers,
        )
        .map((marker) => ({ name: marker.label, at: round(marker.t / 1000) }))
        .sort((a, b) => a.at - b.at),
    };
  };

  const load = planTimelines(
    "load",
    "Load",
    { type: "load" },
    project.timelines.filter((timeline) => !isInteractive(timeline)),
  );
  return {
    duration: load.duration,
    load,
    interactions: project.timelines
      .filter(isInteractive)
      .map((timeline) => planTimelines(timeline.id, timeline.name, timeline.trigger, [timeline])),
  };
}
