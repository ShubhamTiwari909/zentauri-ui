import {
  EFFECT_VARS,
  FILTER_VARS,
  isInteractive,
  isSpring,
  PRESET_CURVES,
  resolveForPlayback,
  staggerChildren,
  staggerDelays,
  type AnimatableProperty,
  type Ease,
  type Project,
  type SpringParams,
  type Stagger,
  type Timeline,
  type Trigger,
} from "@motion-studio/core";
import type { PlanLabel } from "../gsap/plan";

/** Schema property → Motion value name. Motion's independent transforms use the same names. */
export const MOTION_PROPERTY: Record<AnimatableProperty, string> = {
  opacity: "opacity",
  x: "x",
  y: "y",
  scale: "scale",
  rotate: "rotate",
  backgroundColor: "backgroundColor",
  // A path's revealed length: a CSS variable its stroke-dashoffset follows (schema v5).
  draw: "--ms-draw",
  // A path's outline: the d attribute of the <path> inside the layer (schema v5).
  shape: "d",
  // Filters (schema v6): CSS variables the layer's filter reads.
  ...EFFECT_VARS,
  ...FILTER_VARS,
  // Following a path (schema v6) plays as X, Y and Rotate: playback bakes it before planning.
  along: "--ms-along",
};

/**
 * Motion's ease for a segment: "linear", explicit cubic-bezier points (never Motion's presets),
 * or a spring over a segment `duration` seconds long, passed as a function ease.
 */
export type MotionEase =
  "linear" | readonly [number, number, number, number] | { spring: SpringParams; duration: number };

export type MotionTrack = {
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
export type MotionTimelinePlan = {
  id: string;
  name: string;
  trigger: Trigger;
  /** Seconds, stagger delays included. */
  duration: number;
  tracks: MotionTrack[];
  /** Timeline markers, as Motion sequence labels. */
  labels: PlanLabel[];
};

export type MotionPlan = {
  /** Seconds: how long the load timelines run. */
  duration: number;
  load: MotionTimelinePlan;
  interactions: MotionTimelinePlan[];
  /** True when any track animates a colour, so callers include the sRGB mixer. */
  usesColor: boolean;
  /** True when any segment eases with a spring, so callers include the spring function. */
  usesSpring: boolean;
};

const round = (value: number) => Number(value.toFixed(6));

function motionEase(ease: Ease | undefined, segmentMs: number): MotionEase {
  if (ease === undefined || ease === "linear") return "linear";
  if (isSpring(ease)) {
    const { stiffness, damping, mass } = ease;
    return { spring: { stiffness, damping, mass }, duration: round(segmentMs / 1000) };
  }
  return typeof ease === "string" ? PRESET_CURVES[ease] : ease;
}

/**
 * The engine-neutral description of a project's Motion sequences. Every track starts at time 0:
 * a track whose first key is later holds its first value until then, so "before the first key,
 * hold the first value" (ADR 0002) needs no delays. A staggered track targets the group's
 * children with stagger() as their delay. The live adapter and the exporters build from this plan.
 */
export function planMotionSequence(input: Project): MotionPlan {
  // Static rotation becomes part of the rotate tracks (schema v3), so Motion owns every transform.
  if (input.timelines.some((t) => (t.playback?.plays ?? 1) > 1))
    throw Error("Finite repeats require Web Animations.");
  const project = resolveForPlayback(input);
  // A group's layers, or a split text's letters or words (schema v6).
  const childrenOf = (id: string) => staggerChildren(project, id);

  const planTimelines = (
    id: string,
    name: string,
    trigger: Trigger,
    timelines: Timeline[],
  ): MotionTimelinePlan => {
    const tracks: MotionTrack[] = [];
    let durationMs = 0;
    for (const timeline of timelines) {
      for (const track of timeline.tracks) {
        const keys = track.keyframes;
        const children = track.stagger ? childrenOf(track.target) : [];
        const maxDelay = track.stagger
          ? Math.max(...staggerDelays(track.stagger, children.length))
          : 0;
        durationMs = Math.max(durationMs, keys.at(-1)!.t + maxDelay);

        const points = keys.map((key, i) => ({
          t: key.t,
          v: key.v,
          ease: motionEase(key.ease, (keys[i + 1]?.t ?? key.t) - key.t),
        }));
        if (points[0]!.t > 0) points.unshift({ t: 0, v: points[0]!.v, ease: "linear" });
        // A single key at 0 still needs a span to hold its value over.
        if (points.length === 1) points.push({ ...points[0]!, t: 1 });
        const span = Math.max(1, points.at(-1)!.t);

        tracks.push({
          target: track.target,
          ...(track.stagger && {
            stagger: {
              each: round(track.stagger.each / 1000),
              from: track.stagger.from,
              children,
              pieces: track.stagger.by !== undefined,
            },
          }),
          property: MOTION_PROPERTY[track.property],
          values: points.map((point) => point.v),
          times: points.map((point) => round(point.t / span)),
          ease: points.slice(0, -1).map((point) => point.ease),
          duration: round(span / 1000),
          color: track.property === "backgroundColor",
        });
      }
    }
    return {
      id,
      name,
      trigger,
      duration: round(durationMs / 1000),
      tracks,
      labels: timelines
        .flatMap((timeline) => timeline.markers)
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
  const interactions = project.timelines
    .filter(isInteractive)
    .map((timeline) => planTimelines(timeline.id, timeline.name, timeline.trigger, [timeline]));
  const all = [load, ...interactions].flatMap((timeline) => timeline.tracks);
  return {
    duration: load.duration,
    load,
    interactions,
    usesColor: all.some((track) => track.color),
    usesSpring: all.some((track) =>
      track.ease.some((ease) => typeof ease === "object" && "spring" in ease),
    ),
  };
}

/** Parse #rgb, #rrggbb, #rrggbbaa, rgb() or rgba() into 0–255 channels and 0–1 alpha. */
export function parseColor(value: string): [number, number, number, number] {
  if (value.startsWith("#")) {
    let hex = value.slice(1);
    if (hex.length === 3) hex = [...hex].map((digit) => digit + digit).join("");
    const channel = (i: number) => Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return [channel(0), channel(1), channel(2), hex.length === 8 ? channel(3) / 255 : 1];
  }
  const [r = 0, g = 0, b = 0, a = 1] = value.match(/[\d.]+/g)?.map(Number) ?? [];
  return [r, g, b, a];
}

/**
 * Motion mixes colours in linear light by default; the reference mixes gamma-encoded sRGB
 * (ADR 0001). This mixer, passed as Motion's `mixer` transition option, makes them match.
 */
export function srgbMixer(from: unknown, to: unknown) {
  if (typeof from !== "string" || typeof to !== "string") return undefined;
  const a = parseColor(from);
  const b = parseColor(to);
  return (progress: number) => {
    const mix = (i: number) => a[i]! + (b[i]! - a[i]!) * progress;
    return `rgba(${Math.round(mix(0))}, ${Math.round(mix(1))}, ${Math.round(mix(2))}, ${Number(mix(3).toFixed(4))})`;
  };
}
