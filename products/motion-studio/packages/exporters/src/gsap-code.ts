import type { Project } from "@motion-studio/core";
import {
  GSAP_EASE_PRECISION,
  GSAP_ENGINE,
  planGsapTimeline,
  type GsapPlan,
  type GsapTimelinePlan,
  type GsapTween,
  type GsapValue,
} from "@motion-studio/engines";
import { percent, springCall, springHelperLines, type InteractionRuntime } from "./interactions";
import { literal, objectKey } from "./naming";

export const GSAP_VERSION = GSAP_ENGINE.packages[0]!.version;
export const GSAP_CDN = `https://cdn.jsdelivr.net/npm/gsap@${GSAP_VERSION}`;
/** @gsap/react's useGSAP hook, for React exports. */
export const GSAP_REACT_VERSION = "2.1.2";

const objectLiteral = (vars: Record<string, GsapValue>) =>
  `{ ${Object.entries(vars)
    .map(([key, value]) => `${objectKey(key)}: ${literal(value)}`)
    .join(", ")} }`;

export const gsapPlan = (project: Project) => planGsapTimeline(project);

/** Which stagger lookups the code needs: a group's layers (kids), or a split text's pieces. */
export type StaggerUse = { kids: boolean; pieces: boolean };

export const usesStagger = (plan: GsapPlan): StaggerUse => {
  const staggers = [plan.load, ...plan.interactions].flatMap((timeline) =>
    timeline.tweens.flatMap((t) => (t.stagger ? [t.stagger] : [])),
  );
  return {
    kids: staggers.some((stagger) => !stagger.pieces),
    pieces: staggers.some((stagger) => stagger.pieces),
  };
};

/** The spring function and the named-ease block: the same curves the editor previews. */
export function gsapEaseLines(plan: GsapPlan, ts: boolean): string[] {
  if (plan.eases.length === 0) return [];
  const springs = plan.eases.some((ease) => ease.kind === "spring");
  return [
    ...(springs ? springHelperLines(ts) : []),
    springs
      ? `// Cubic-bezier curves and springs, the same ones the editor previews.`
      : `// Cubic-bezier curves, the same ones the editor previews.`,
    `const ease = {`,
    ...plan.eases.map((ease) =>
      ease.kind === "bezier"
        ? `  ${ease.name}: CustomEase.create("${ease.name}", "${ease.path}", { precision: ${GSAP_EASE_PRECISION} }),`
        : `  ${ease.name}: ${springCall(ease.spring, ease.duration)},`,
    ),
    `};`,
    ``,
  ];
}

/** Starting values for every animated element, `indent` deep. */
export function gsapSetLines(plan: GsapPlan, indent: string): string[] {
  if (plan.sets.length === 0) return [];
  return [
    `${indent}// Starting values, held until each track's first keyframe.`,
    ...plan.sets.flatMap((set) => {
      // A shape is the d attribute of the layer's path.
      const { d, ...vars } = set.vars;
      return [
        ...(Object.keys(vars).length > 0
          ? [`${indent}gsap.set(el("${set.target}"), ${objectLiteral(vars)});`]
          : []),
        ...(d !== undefined
          ? [`${indent}gsap.set(shape("${set.target}"), { attr: { d: ${literal(d)} } });`]
          : []),
      ];
    }),
  ];
}

/**
 * GSAP's own stagger where it shares our rule (from the first or last child), and the delay
 * written out for the middle: GSAP's "center" spreads delays wider than Motion's.
 */
function staggerOption(tween: GsapTween, ts: boolean): string {
  const stagger = tween.stagger;
  if (!stagger) return "";
  if (stagger.from === "first") return `, stagger: ${stagger.each}`;
  if (stagger.from === "last") return `, stagger: { each: ${stagger.each}, from: "end" }`;
  const middle = (stagger.children.length - 1) / 2;
  return `, stagger: (i${ts ? ": number" : ""}) => ${stagger.each} * Math.abs(i - ${middle})`;
}

/** One timeline's tweens and labels, on the variable `name`, `indent` deep. */
export function gsapTweenLines(
  timeline: GsapTimelinePlan,
  name: string,
  indent: string,
  ts: boolean,
): string[] {
  const lines = timeline.tweens.map((tween) => {
    // A layer following a path (schema v6): evenly spaced samples, straight from one to the next.
    if (tween.keyframes) {
      const values = Object.entries(tween.keyframes)
        .map(([property, list]) => `${objectKey(property)}: [${list.join(", ")}]`)
        .join(", ");
      return `${indent}${name}.to(el("${tween.target}"), { keyframes: { ${values}, easeEach: "none" }, duration: ${tween.duration}, ease: "none" }, ${tween.position});`;
    }
    const shape = tween.property === "d";
    const target = tween.stagger
      ? `${tween.stagger.pieces ? "pieces" : "kids"}("${tween.target}")`
      : shape
        ? `shape("${tween.target}")`
        : `el("${tween.target}")`;
    const ease = tween.ease === "none" ? `"none"` : `ease.${tween.ease}`;
    const key = objectKey(tween.property);
    // GSAP tweens a path's d through its attr plugin, number by number.
    const from = shape ? `attr: { d: ${literal(tween.from)} }` : `${key}: ${literal(tween.from)}`;
    const to = shape ? `attr: { d: ${literal(tween.to)} }` : `${key}: ${literal(tween.to)}`;
    return `${indent}${name}.fromTo(${target}, { ${from} }, { ${to}, duration: ${tween.duration}, ease: ${ease}, immediateRender: false${staggerOption(tween, ts)} }, ${tween.position});`;
  });
  if (timeline.labels.length > 0) {
    lines.push(`${indent}// Markers from the editor, so you can seek or play to them by name.`);
    for (const label of timeline.labels) {
      lines.push(`${indent}${name}.addLabel(${JSON.stringify(label.name)}, ${label.at});`);
    }
  }
  return lines;
}

/** Does the plan morph any path (so the module needs its shape() lookup)? */
export const gsapUsesShape = (plan: GsapPlan) =>
  [plan.load, ...plan.interactions].some((timeline) =>
    timeline.tweens.some((t) => t.property === "d"),
  );

/** ScrollTrigger's start or end: "0% 100%" puts the target's top at the window's bottom. */
const gsapPoint = ([target, viewport]: readonly [number, number]) =>
  `"${percent(target)} ${percent(viewport)}"`;

/**
 * How GSAP exports play interactions: timelines play, reverse and restart; ScrollTrigger plays
 * scroll, in-view and pinned timelines, inside the page's context when it has one.
 */
export const GSAP_INTERACTIONS: InteractionRuntime = {
  timelineType: "gsap.core.Timeline",
  replayUsesForward: false,
  helpers: (needs, t) => [
    ...(needs.forward
      ? [`const forward = (tl${t}) => (reduced ? tl.progress(1).pause() : tl.play());`]
      : []),
    ...(needs.back
      ? [`const back = (tl${t}) => (reduced ? tl.progress(0).pause() : tl.reverse());`]
      : []),
    ...(needs.toggle
      ? [
          `const toggle = (tl${t}) => (tl.progress() === 0 || tl.reversed() ? forward(tl) : back(tl));`,
        ]
      : []),
    ...(needs.restart
      ? [`const replay = (tl${t}) => (reduced ? tl.progress(1).pause() : tl.restart());`]
      : []),
  ],
  scrolling(wiring, { lookup, section, context }) {
    const body: string[] = [];
    for (const { trigger, name } of wiring) {
      if (trigger.type === "pin") {
        body.push(
          `if (reduced) {`,
          `  ${name}.progress(1);`,
          `} else {`,
          `  ScrollTrigger.create({ trigger: ${section}, start: "top top", end: "bottom bottom", animation: ${name}, scrub: true });`,
          `}`,
        );
        continue;
      }
      if (trigger.type !== "scroll" && trigger.type !== "view") continue;
      const target = `${lookup}("${trigger.target}")`;
      if (trigger.type === "scroll") {
        body.push(
          `if (reduced) {`,
          `  ${name}.progress(1);`,
          `} else {`,
          `  ScrollTrigger.create({ trigger: ${target}, start: ${gsapPoint(trigger.start)}, end: ${gsapPoint(trigger.end)}, animation: ${name}, scrub: true });`,
          `}`,
        );
      } else {
        const range = `start: "0% ${percent(1 - trigger.inset)}", end: "100% ${percent(trigger.inset)}"`;
        body.push(
          trigger.once
            ? `ScrollTrigger.create({ trigger: ${target}, ${range}, once: true, onEnter: () => forward(${name}) });`
            : `ScrollTrigger.create({ trigger: ${target}, ${range}, onEnter: () => forward(${name}), onEnterBack: () => forward(${name}), onLeave: () => back(${name}), onLeaveBack: () => back(${name}) });`,
        );
      }
    }
    // GSAP's ScrollTriggers go with the animation: its context, or useGSAP in React.
    const lines = context
      ? [
          `// ScrollTrigger plays these as the page scrolls; adding them to the context lets destroy() remove them.`,
          `context.add(() => {`,
          ...body.map((line) => `  ${line}`),
          `});`,
        ]
      : [
          `// ScrollTrigger plays these as the page scrolls; useGSAP removes them on unmount.`,
          ...body,
        ];
    return { lines, cleanup: [] };
  },
};
