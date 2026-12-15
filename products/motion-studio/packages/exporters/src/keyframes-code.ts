import { isInteractive, type Project } from "@motion-studio/core";
import {
  planWaapi,
  WAAPI_VARIABLES,
  type WaapiAnimationPlan,
  type WaapiPlan,
  type WaapiTimelinePlan,
} from "@motion-studio/engines";
import { timelineNames, triggerComment } from "./interactions";
import { slug } from "./naming";

/**
 * CSS keyframes exports (ADR 0023): the animation is a stylesheet. It is the Web Animations plan
 * (ADR 0022) written as CSS: one @keyframes per track, each layer's `animation` list, registered
 * variables as @property rules. Load timelines play on their own, with no script; triggered
 * timelines wait paused, for a small script (keyframesModule) to play them.
 */

export const keyframesPlan = (project: Project) => planWaapi(project);

/** Does the export need a script? Only to play hover, click, scroll and in-view timelines. */
export const keyframesNeedScript = (project: Project) => project.timelines.some(isInteractive);

/** CSS property names: element.animate() names them in camelCase. */
const cssProperty = (property: string) =>
  property.startsWith("--") ? property : property.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const percent = (offset: number) => `${Number((offset * 100).toFixed(4))}%`;

/** The prefix every @keyframes of one timeline shares: the script finds them by it. */
export const keyframesPrefix = (project: Project, timeline: string) =>
  `ms-${slug(project.project.name)}-${timeline}-`;

type Entry = {
  name: string;
  animation: WaapiAnimationPlan;
  /** Interactions wait paused for the script; load timelines run. */
  paused: boolean;
};

/**
 * Each timeline's animations with their @keyframes names: "ms-hero-entrance-load-1". The
 * children of a staggered track share one rule when their keyframes are the same, and differ
 * only by delay; any that differ get their own.
 */
function named(project: Project, plan: WaapiPlan) {
  const names = timelineNames(plan.interactions);
  const timelines: { timeline: WaapiTimelinePlan; key: string; paused: boolean }[] = [
    { timeline: plan.load, key: "load", paused: false },
    ...plan.interactions.map((timeline) => ({
      timeline,
      key: names.get(timeline.id)!,
      paused: true,
    })),
  ];
  return timelines.map(({ timeline, key, paused }) => {
    const rules = [
      ...new Set(
        timeline.animations.map(({ track, property, keyframes }) =>
          JSON.stringify([track, property, keyframes]),
        ),
      ),
    ];
    return {
      timeline,
      key,
      entries: timeline.animations.map((animation): Entry => {
        const rule = JSON.stringify([animation.track, animation.property, animation.keyframes]);
        return {
          name: `${keyframesPrefix(project, key)}${rules.indexOf(rule) + 1}`,
          animation,
          paused,
        };
      }),
    };
  });
}

function keyframesRule(name: string, animation: WaapiAnimationPlan): string[] {
  const property = cssProperty(animation.property);
  return [
    `@keyframes ${name} {`,
    ...animation.keyframes.flatMap(({ offset, value, easing }) => [
      `  ${percent(offset)} {`,
      `    ${property}: ${value};`,
      ...(easing === "linear" ? [] : [`    animation-timing-function: ${easing};`]),
      `  }`,
    ]),
    `}`,
  ];
}

/**
 * The animation as a stylesheet. Selectors are data attributes, so it works whatever styles the
 * layers (plain CSS, Tailwind, CSS Modules, Vue's or Svelte's scoping), and the names start with
 * the project's, so two exports on one page keep their own (ADR 0014).
 */
export function keyframesStylesheet(project: Project): string {
  const plan = keyframesPlan(project);
  const stage = `[data-ms-stage="${slug(project.project.name)}"]`;
  const timelines = named(project, plan);
  const properties = new Set(
    timelines.flatMap(({ entries }) => entries.map(({ animation }) => animation.property)),
  );
  const variables = WAAPI_VARIABLES.filter((variable) => properties.has(variable.name));

  // One rule per element: its animations, in order, across every timeline.
  const byTarget = new Map<string, Entry[]>();
  for (const { entries } of timelines)
    for (const entry of entries) {
      const selector = `${stage} [data-ms-id="${entry.animation.target}"]${entry.animation.path ? " path" : ""}`;
      byTarget.set(selector, [...(byTarget.get(selector) ?? []), entry]);
    }

  const written = new Set<string>();
  const keyframes = timelines.flatMap(({ timeline, entries }) => {
    const rules = entries.flatMap(({ name, animation }) => {
      if (written.has(name)) return [];
      written.add(name);
      return [``, ...keyframesRule(name, animation)];
    });
    if (rules.length === 0) return [];
    return [
      ``,
      timeline.trigger.type === "load"
        ? `/* Plays on load. */`
        : `/* ${triggerComment(project, timeline.trigger).replace(/^\/\/ /, "")} It waits, paused, for the script. */`,
      ...rules.slice(1),
    ];
  });

  const elements = [...byTarget].flatMap(([selector, entries]) => [
    ``,
    `${selector} {`,
    `  animation:`,
    ...entries.map(
      ({ name, animation, paused }, i) =>
        `    ${name} ${animation.duration}ms linear ${animation.delay}ms both${paused ? " paused" : ""}${i === entries.length - 1 ? ";" : ","}`,
    ),
    ...(entries.some(({ animation }) => animation.composite === "add")
      ? [
          `  /* X and Y each move the layer; their translations add up. */`,
          `  animation-composition: ${entries.map(({ animation }) => animation.composite).join(", ")};`,
        ]
      : []),
    `}`,
  ]);

  // Reduced motion: load timelines show their end at once; triggered ones keep their timing,
  // and the script jumps them to their end or start.
  const reduced = [...byTarget]
    .filter(([, entries]) => entries.some((entry) => !entry.paused))
    .flatMap(([selector, entries]) => [
      `  ${selector} {`,
      `    animation-duration: ${entries.map(({ animation, paused }) => (paused ? `${animation.duration}ms` : "0s")).join(", ")};`,
      `    animation-delay: ${entries.map(({ animation, paused }) => (paused ? `${animation.delay}ms` : "0s")).join(", ")};`,
      `  }`,
    ]);

  return [
    `/*`,
    ` * ${project.project.name.replaceAll("*/", "* /").replace(/[\r\n]+/g, " ")}: the animation, as CSS keyframes. The browser plays it with no`,
    ` * script; selectors use the layers' data attributes, so it works whatever styles them.`,
    ` */`,
    ...variables.flatMap((variable) => [
      ``,
      `/* Registered so it blends smoothly instead of jumping. */`,
      `@property ${variable.name} {`,
      `  syntax: "<number>";`,
      `  inherits: ${variable.inherits};`,
      `  initial-value: ${variable.initialValue};`,
      `}`,
    ]),
    ...keyframes,
    ...elements,
    ...(reduced.length > 0
      ? [
          ``,
          `/* Visitors who ask for reduced motion see the finished state at once. */`,
          `@media (prefers-reduced-motion: reduce) {`,
          ...reduced,
          `}`,
        ]
      : []),
    ``,
  ].join("\n");
}

/** The timelines the script plays, and the @keyframes prefix it finds each by. */
export function keyframesTriggered(project: Project) {
  const plan = keyframesPlan(project);
  const names = timelineNames(plan.interactions);
  return plan.interactions.map((timeline) => ({
    timeline,
    name: names.get(timeline.id)!,
    prefix: keyframesPrefix(project, names.get(timeline.id)!),
  }));
}
