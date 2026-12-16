import type { Project } from "@motion-studio/core";
import {
  planWaapi,
  WAAPI_VARIABLES,
  type WaapiAnimationPlan,
  type WaapiPlan,
  type WaapiTimelinePlan,
} from "@motion-studio/engines";
import { percent, type InteractionRuntime } from "./interactions";
import { literal, objectKey } from "./naming";

/**
 * Web Animations exports (ADR 0022): the browser's own animation engine, with no package. The
 * code is the engines' plan written out: each layer's animation with element.animate(), grouped
 * into timelines that play, reverse and seek as one.
 */

export const waapiPlan = (project: Project) => planWaapi(project);

const timelinesOf = (plan: WaapiPlan) => [plan.load, ...plan.interactions];

/** Springs, as named linear() curves: they are long, so each is written once. */
function springNames(plan: WaapiPlan): Map<string, string> {
  const names = new Map<string, string>();
  for (const animation of timelinesOf(plan).flatMap((timeline) => timeline.animations))
    for (const { easing } of animation.keyframes)
      if (easing.startsWith("linear(") && !names.has(easing))
        names.set(easing, `spring${names.size + 1}`);
  return names;
}

/** The variables a project animates, of the ones the engine registers. */
const usedVariables = (plan: WaapiPlan) => {
  const properties = new Set(
    timelinesOf(plan).flatMap((timeline) => timeline.animations.map((a) => a.property)),
  );
  return WAAPI_VARIABLES.filter((variable) => properties.has(variable.name));
};

/**
 * What every Web Animations module starts with: the CSS variables it animates, registered so they
 * blend; its springs; and the two helpers that build and group the animations.
 */
export function waapiHelperLines(plan: WaapiPlan, ts: boolean): string[] {
  const variables = usedVariables(plan);
  const springs = springNames(plan);
  return [
    ...(variables.length > 0
      ? [
          `// The CSS variables it animates, registered so they blend smoothly instead of jumping.`,
          `for (const [name, initialValue, inherits] of [`,
          ...variables.map(
            (v) =>
              `  [${JSON.stringify(v.name)}, ${JSON.stringify(v.initialValue)}, ${v.inherits}],`,
          ),
          ts ? `] as const) {` : `]) {`,
          `  try {`,
          `    CSS.registerProperty({ name, syntax: "<number>", initialValue, inherits });`,
          `  } catch {`,
          `    // Already registered.`,
          `  }`,
          `}`,
          ``,
        ]
      : []),
    ...(springs.size > 0
      ? [
          `// Springs, as linear() curves sampled from the same spring the editor previews.`,
          `const ease = {`,
          ...[...springs].map(([curve, name]) => `  ${name}: ${JSON.stringify(curve)},`),
          `};`,
          ``,
        ]
      : []),
    `/** One layer's animation: it holds its first and last keyframes before and after it plays. */`,
    ts
      ? `const animate = (target: Element, keyframes: Keyframe[], length: number, delay = 0, composite: CompositeOperation = "replace") =>`
      : `const animate = (target, keyframes, length, delay = 0, composite = "replace") =>`,
    `  target.animate(keyframes, { duration: length, delay, fill: "both", composite });`,
    ``,
    ...groupHelperLines(ts),
  ];
}

/**
 * The group() helper: a timeline's animations, paused and padded to one length, so they play,
 * reverse and seek as one. Shared by Web Animations and CSS keyframes exports, whose CSS
 * animations are Animation objects too.
 */
export function groupHelperLines(ts: boolean): string[] {
  const bang = ts ? "!" : "";
  return [
    `/**`,
    ` * A timeline: its layers' animations, paused, each padded to the timeline's length so they`,
    ` * play, reverse and seek as one.`,
    ` */`,
    ts
      ? `function group(duration: number, animations: Animation[]) {`
      : `function group(duration, animations) {`,
    `  for (const animation of animations) {`,
    `    const { delay = 0, duration: length = 0 } = animation.effect${bang}.getTiming();`,
    `    animation.effect${bang}.updateTiming({ endDelay: duration - Number(delay) - Number(length) });`,
    `    animation.pause();`,
    `  }`,
    `  return {`,
    `    duration,`,
    `    get time() {`,
    `      return Number(animations[0]?.currentTime ?? 0);`,
    `    },`,
    `    get rate() {`,
    `      return animations[0]?.playbackRate ?? 1;`,
    `    },`,
    ts ? `    seek(time: number) {` : `    seek(time) {`,
    `      for (const animation of animations) animation.currentTime = time;`,
    `    },`,
    `    play(rate = 1) {`,
    `      for (const animation of animations) {`,
    `        animation.playbackRate = rate;`,
    `        animation.play();`,
    `      }`,
    `    },`,
    `    pause() {`,
    `      for (const animation of animations) animation.pause();`,
    `    },`,
    `    cancel() {`,
    `      for (const animation of animations) animation.cancel();`,
    `    },`,
    `  };`,
    `}`,
    ...(ts ? [``, `type Timeline = ReturnType<typeof group>;`] : []),
    ``,
  ];
}

/** A keyframe list as code: offsets and easings with each value. */
function keyframesLiteral(animation: WaapiAnimationPlan, springs: Map<string, string>): string {
  const frames = animation.keyframes.map(({ offset, value, easing }) => {
    const parts = [
      `offset: ${offset}`,
      `${objectKey(animation.property)}: ${literal(value)}`,
      ...(easing === "linear"
        ? []
        : [
            `easing: ${springs.has(easing) ? `ease.${springs.get(easing)}` : JSON.stringify(easing)}`,
          ]),
    ];
    return `{ ${parts.join(", ")} }`;
  });
  return `[${frames.join(", ")}]`;
}

/**
 * A timeline as code: `group(duration, [animate(…), …])`. A staggered track's children share
 * one keyframe list, each animated after its delay.
 */
export function waapiTimelineLines(
  plan: WaapiPlan,
  timeline: WaapiTimelinePlan,
  indent: string,
  /** The element for an id expression: `el("headline")`, or a morphing path's `shape(id)`. */
  lookup: (id: string, path: boolean) => string,
): string[] {
  const springs = springNames(plan);
  const byTrack = new Map<string, WaapiAnimationPlan[]>();
  for (const animation of timeline.animations) {
    const key =
      byTrack.has(animation.track) &&
      byTrack.get(animation.track)![0]!.keyframes !== animation.keyframes
        ? animation.track + ":" + animation.target
        : animation.track;
    byTrack.set(key, [...(byTrack.get(key) ?? []), animation]);
  }
  const lines: string[] = [];
  for (const animations of byTrack.values()) {
    const first = animations[0]!;
    const frames = keyframesLiteral(first, springs);
    const tail = first.composite === "add" ? `, "add"` : "";
    if (animations.length === 1) {
      const delay = first.delay > 0 || tail ? `, ${first.delay}` : "";
      lines.push(
        `${indent}animate(${lookup(JSON.stringify(first.target), first.path)}, ${frames}, ${first.duration}${delay}${tail}),`,
      );
    } else {
      const ids = JSON.stringify(animations.map((a) => a.target));
      const delays = JSON.stringify(animations.map((a) => a.delay));
      lines.push(
        `${indent}...${ids}.map((id, i) =>`,
        `${indent}  animate(${lookup("id", first.path)}, ${frames}, ${first.duration}, ${delays}[i]${tail}),`,
        `${indent}),`,
      );
    }
  }
  return lines;
}

/**
 * How Web Animations exports play interactions: a timeline plays at rate 1 or −1, only when it
 * has somewhere to go (the browser would otherwise rewind it first); scroll and pinned timelines
 * follow the page's scroll through a small handler; in view uses an IntersectionObserver.
 */
export const WAAPI_INTERACTIONS: InteractionRuntime = {
  timelineType: "Timeline",
  replayUsesForward: false,
  helpers: (needs, t) => [
    ...(needs.forward
      ? [
          `const forward = (timeline${t}) => {`,
          `  if (reduced) timeline.seek(timeline.duration);`,
          `  else if (timeline.time < timeline.duration || timeline.rate < 0) timeline.play(1);`,
          `};`,
        ]
      : []),
    ...(needs.back
      ? [
          `const back = (timeline${t}) => {`,
          `  if (reduced) timeline.seek(0);`,
          `  else if (timeline.time > 0) timeline.play(-1);`,
          `};`,
        ]
      : []),
    ...(needs.toggle
      ? [
          `const toggle = (timeline${t}) =>`,
          `  timeline.rate > 0 && timeline.time > 0 ? back(timeline) : forward(timeline);`,
        ]
      : []),
    ...(needs.restart
      ? [
          `const replay = (timeline${t}) => {`,
          `  timeline.seek(reduced ? timeline.duration : 0);`,
          `  if (!reduced) timeline.play(1);`,
          `};`,
        ]
      : []),
  ],
  scrolling(wiring, { ts, lookup, section }) {
    const scroll = wiring.filter((w) => w.trigger.type === "scroll" || w.trigger.type === "pin");
    const view = wiring.filter((w) => w.trigger.type === "view");
    const lines: string[] = [];
    const cleanup: string[] = [];
    if (scroll.length > 0) {
      lines.push(
        `// Scroll: a timeline's time follows the page's scroll between its start and end lines, where`,
        `// a point on its layer ([0–1 down the layer, 0–1 down the window]) crosses a line in the window.`,
        ts
          ? `const scrolled: [Element, readonly [number, number], readonly [number, number], Timeline][] = [`
          : `const scrolled = [`,
      );
      for (const { trigger, name } of scroll) {
        if (trigger.type === "pin") {
          lines.push(`  [${section}, [0, 0], [1, 1], ${name}],`);
        } else if (trigger.type === "scroll") {
          lines.push(
            `  [${lookup}("${trigger.target}"), [${trigger.start.join(", ")}], [${trigger.end.join(", ")}], ${name}],`,
          );
        }
      }
      lines.push(
        `];`,
        `const follow = () => {`,
        `  for (const [target, start, end, timeline] of scrolled) {`,
        `    const { top, height } = target.getBoundingClientRect();`,
        ts
          ? `    const line = ([at, view]: readonly [number, number]) => top + height * at - innerHeight * view;`
          : `    const line = ([at, view]) => top + height * at - innerHeight * view;`,
        `    const progress = line(start) / (line(start) - line(end));`,
        `    timeline.seek(reduced ? timeline.duration : Math.min(1, Math.max(0, progress)) * timeline.duration);`,
        `  }`,
        `};`,
        `follow();`,
        `addEventListener("scroll", follow, { passive: true });`,
        `addEventListener("resize", follow);`,
      );
      cleanup.push(
        `removeEventListener("scroll", follow);`,
        `removeEventListener("resize", follow);`,
      );
    }
    if (view.length > 0) {
      if (scroll.length > 0) lines.push(``);
      lines.push(`// In view: plays while any part of the layer is in the window, less its inset.`);
      view.forEach(({ trigger, name }, i) => {
        if (trigger.type !== "view") return;
        const observer = `seen${i + 1}`;
        lines.push(
          `const ${observer} = new IntersectionObserver(`,
          `  ([entry]) => {`,
          trigger.once
            ? `    if (!entry.isIntersecting) return;`
            : `    if (!entry.isIntersecting) return back(${name});`,
          `    forward(${name});`,
          ...(trigger.once ? [`    ${observer}.disconnect();`] : []),
          `  },`,
          `  { rootMargin: "-${percent(trigger.inset)} 0px -${percent(trigger.inset)} 0px" },`,
          `);`,
          `${observer}.observe(${lookup}("${trigger.target}"));`,
        );
        cleanup.push(`${observer}.disconnect();`);
      });
    }
    return { lines, cleanup };
  },
};
