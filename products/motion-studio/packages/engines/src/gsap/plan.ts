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

/** Schema property → GSAP property. GSAP composes translate → rotate → scale, matching ADR 0001. */
export const GSAP_PROPERTY: Record<AnimatableProperty, string> = {
  opacity: "opacity",
  x: "x",
  y: "y",
  scale: "scale",
  rotate: "rotation",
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

export type GsapValue = number | string;

/**
 * How finely CustomEase samples a cubic-bezier: 2 builds a 400-point lookup instead of the
 * default 200. At the default, a long move (820 px) drifts about 0.08% of its length from the
 * exact curve early in an ease-out; at 2 it stays within the parity tolerances. The editor's
 * GSAP preview and GSAP exports both use it.
 */
export const GSAP_EASE_PRECISION = 2;

/**
 * A named ease. A cubic-bezier becomes a CustomEase from its SVG path. A spring becomes a
 * function ease built from the same closed-form spring the reference uses, for a segment
 * `duration` seconds long.
 */
export type GsapEase =
  | { name: string; kind: "bezier"; path: string }
  | { name: string; kind: "spring"; spring: SpringParams; duration: number };

/** Values an element holds before its first key, set once at the start. */
export type GsapSet = { kind: "set"; target: string; vars: Record<string, GsapValue> };

export type GsapTween = {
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
export type PlanLabel = { name: string; at: number };

/** One GSAP timeline: the load timelines merged, or one interaction. */
export type GsapTimelinePlan = {
  id: string;
  name: string;
  trigger: Trigger;
  /** Seconds, stagger delays included. */
  duration: number;
  tweens: GsapTween[];
  labels: PlanLabel[];
};

export type GsapPlan = {
  /** Seconds: how long the load timelines run. */
  duration: number;
  eases: GsapEase[];
  sets: GsapSet[];
  /** Every load timeline, merged into one that plays on load. */
  load: GsapTimelinePlan;
  /** One paused timeline per hover or click timeline, played by its trigger. */
  interactions: GsapTimelinePlan[];
};

const round = (value: number) => Number(value.toFixed(6));
const seconds = (ms: number) => round(ms / 1000);

const bezierPath = ([x1, y1, x2, y2]: readonly number[]) => `M0,0 C${x1},${y1} ${x2},${y2} 1,1`;

/** Names eases as they're met: presets keep their names, curves and springs are numbered. */
function easeNamer() {
  const eases = new Map<string, GsapEase>();
  let curves = 0;
  let springs = 0;
  const name = (ease: Exclude<Ease, "linear">, segmentMs: number): string => {
    if (isSpring(ease)) {
      const key = `spring:${ease.stiffness},${ease.damping},${ease.mass},${segmentMs}`;
      let entry = eases.get(key);
      if (!entry) {
        const { stiffness, damping, mass } = ease;
        entry = {
          name: `spring${++springs}`,
          kind: "spring",
          spring: { stiffness, damping, mass },
          duration: seconds(segmentMs),
        };
        eases.set(key, entry);
      }
      return entry.name;
    }
    const points = typeof ease === "string" ? PRESET_CURVES[ease] : ease;
    const key = typeof ease === "string" ? ease : points.join(",");
    let entry = eases.get(key);
    if (!entry) {
      entry = {
        name: typeof ease === "string" ? ease : `curve${++curves}`,
        kind: "bezier",
        path: bezierPath(points),
      };
      eases.set(key, entry);
    }
    return entry.name;
  };
  const list = (): GsapEase[] => {
    const all = [...eases.values()];
    const presets = all.filter((e) => e.kind === "bezier" && e.name in PRESET_CURVES);
    presets.sort((a, b) => a.name.localeCompare(b.name));
    return [...presets, ...all.filter((e) => !presets.includes(e))];
  };
  return { name, list };
}

/**
 * The engine-neutral description of a project's GSAP timelines. The live adapter and the code
 * exporter both build from this, so preview and export can't drift apart.
 */
export function planGsapTimeline(input: Project): GsapPlan {
  // Static rotation becomes part of the rotate tracks (schema v3), so GSAP owns every transform.
  if (input.timelines.some((t) => (t.playback?.plays ?? 1) > 1))
    throw Error("Finite repeats require Web Animations.");
  const project = resolveForPlayback(input);
  const eases = easeNamer();
  const initial = new Map<string, Record<string, GsapValue>>();
  // A group's layers, or a split text's letters or words (schema v6).
  const childrenOf = (id: string) => staggerChildren(project, id);

  const planTimelines = (id: string, name: string, trigger: Trigger, timelines: Timeline[]) => {
    const tweens: GsapTween[] = [];
    const pathTweens = new Map<string, GsapTween>();
    let durationMs = 0;
    for (const timeline of timelines) {
      for (const track of timeline.tracks) {
        const property = GSAP_PROPERTY[track.property];
        const keys = track.keyframes;
        const targets = track.stagger ? childrenOf(track.target) : [track.target];
        const delays = track.stagger ? staggerDelays(track.stagger, targets.length) : [0];
        for (const target of targets) {
          const vars = initial.get(target) ?? {};
          vars[property] = keys[0]!.v;
          initial.set(target, vars);
        }
        durationMs = Math.max(durationMs, keys.at(-1)!.t + Math.max(...delays));

        // A baked path (schema v6): its X, Y and Rotate samples become one keyframes tween.
        const baked = track.id.match(/^(.*)--along-(x|y|rotate)$/);
        if (baked && keys.length > 1) {
          const source = `${baked[1]}:${track.target}`;
          let tween = pathTweens.get(source);
          if (!tween) {
            tween = {
              kind: "tween",
              target: track.target,
              property: "keyframes",
              from: 0,
              to: 0,
              position: seconds(keys[0]!.t),
              duration: seconds(keys.at(-1)!.t - keys[0]!.t),
              ease: "none",
              keyframes: {},
            };
            pathTweens.set(source, tween);
            tweens.push(tween);
          }
          tween.keyframes![property] = keys.map((key) => round(Number(key.v)));
          continue;
        }

        for (let i = 0; i < keys.length - 1; i++) {
          const from = keys[i]!;
          const to = keys[i + 1]!;
          tweens.push({
            kind: "tween",
            target: track.target,
            ...(track.stagger && {
              stagger: {
                each: seconds(track.stagger.each),
                from: track.stagger.from,
                children: targets,
                delays: delays.map(seconds),
                pieces: track.stagger.by !== undefined,
              },
            }),
            property,
            from: from.v,
            to: to.v,
            position: seconds(from.t),
            duration: seconds(to.t - from.t),
            ease:
              from.ease === undefined || from.ease === "linear"
                ? "none"
                : eases.name(from.ease, to.t - from.t),
          });
        }
      }
    }
    tweens.sort((a, b) => a.position - b.position);
    const labels = timelines
      .flatMap((timeline) => timeline.markers)
      .map((marker) => ({ name: marker.label, at: seconds(marker.t) }))
      .sort((a, b) => a.at - b.at);
    return { id, name, trigger, duration: seconds(durationMs), tweens, labels };
  };

  const loadTimelines = project.timelines.filter((timeline) => !isInteractive(timeline));
  const load = planTimelines("load", "Load", { type: "load" }, loadTimelines);
  const interactions = project.timelines
    .filter(isInteractive)
    .map((timeline) => planTimelines(timeline.id, timeline.name, timeline.trigger, [timeline]));

  return {
    duration: load.duration,
    eases: eases.list(),
    sets: [...initial].map(([target, vars]) => ({ kind: "set", target, vars })),
    load,
    interactions,
  };
}
