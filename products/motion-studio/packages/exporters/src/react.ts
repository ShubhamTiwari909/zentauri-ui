import type { Project } from "@motion-studio/core";
import { keyframesModule, REDUCED_MOTION, waapiModule } from "./animation";
import { keyframesNeedScript } from "./keyframes-code";
import {
  GSAP_INTERACTIONS,
  gsapEaseLines,
  gsapPlan,
  gsapSetLines,
  gsapTweenLines,
  gsapUsesShape,
  usesStagger,
} from "./gsap-code";
import {
  interactionImports,
  springHelperLines,
  timelineNames,
  triggerComment,
  wiringLines,
} from "./interactions";
import { stageMarkup, type Classes } from "./markup";
import {
  MOTION_INTERACTIONS,
  motionMixerLines,
  motionPlan,
  motionSequenceLines,
  motionUsesShape,
  motionStaggerUse,
  motionUsesStagger,
} from "./motion-code";
import { componentName } from "./naming";

export type ComponentOptions = {
  classes: Classes;
  /**
   * How the component imports its own stylesheet: `import "./Name.css";` for plain CSS,
   * `import styles from "./Name.module.css";` for CSS Modules, or null for Tailwind.
   */
  stylesheet: string | null;
  /** How it imports the animation's own stylesheet (CSS keyframes), or null. */
  animation?: string | null;
  ts: boolean;
};

/** Inside a scoped hook, plain selectors resolve within the component. */
function selectorLines(
  ts: boolean,
  stagger: { kids: boolean; pieces: boolean },
  shape: boolean,
  indent: string,
): string[] {
  const id = ts ? "id: string" : "id";
  return [
    `${indent}const el = (${id}) => \`[data-ms-id="\${id}"]\`;`,
    ...(stagger.kids
      ? [
          `${indent}// A staggered group animates its layers, in stacking order.`,
          `${indent}const kids = (${id}) => \`[data-ms-id="\${id}"] > *\`;`,
        ]
      : []),
    ...(stagger.pieces
      ? [
          `${indent}// A split text animates its letters or words, in reading order.`,
          `${indent}const pieces = (${id}) => \`[data-ms-id="\${id}"] [data-ms-piece]\`;`,
        ]
      : []),
    ...(shape
      ? [
          `${indent}// A morphing path's outline is the d attribute of the <path> inside its layer.`,
          `${indent}const shape = (${id}) => \`[data-ms-id="\${id}"] path\`;`,
        ]
      : []),
  ];
}

/**
 * Listeners need the element itself: find it inside the component. `scope` is how TypeScript
 * reaches the component's element: GSAP's ref is typed, Motion's useAnimate scope isn't.
 */
const nodeLine = (ts: boolean, indent: string, scope: string) =>
  ts
    ? `${indent}const node = (id: string) => ${scope}.querySelector<HTMLElement>(el(id))!;`
    : `${indent}const node = (id) => scope.current.querySelector(el(id));`;

const render = (project: Project, classes: Classes) => [
  `  return (`,
  ...stageMarkup(project, "jsx", classes, { tag: "section", extra: " ref={scope}" }).map(
    (line) => `    ${line}`,
  ),
  `  );`,
];

/**
 * A function component that plays the load timeline on mount; hover and click timelines play
 * from their triggers. useGSAP reverts every style on unmount, and the listeners go with it.
 */
export function reactGsapComponent(project: Project, options: ComponentOptions): string {
  const name = componentName(project.project.name);
  const plan = gsapPlan(project);
  const names = timelineNames(plan.interactions);
  const wiring = plan.interactions.map((i) => ({ trigger: i.trigger, name: names.get(i.id)! }));
  const indent = "      ";
  const { scroll, view } = interactionImports(project);
  const scrollTrigger = scroll || view;
  const wired = wiringLines(wiring, {
    runtime: GSAP_INTERACTIONS,
    ts: options.ts,
    lookup: "node",
    indent,
    context: false,
    // A pinned stage's section wraps the component's own element.
    section: options.ts ? "scope.current!.parentElement!" : "scope.current.parentElement",
  });
  return [
    `import { useGSAP } from "@gsap/react";`,
    `import { gsap } from "gsap";`,
    `import { CustomEase } from "gsap/CustomEase";`,
    ...(scrollTrigger ? [`import { ScrollTrigger } from "gsap/ScrollTrigger";`] : []),
    `import { useRef } from "react";`,
    ...(options.stylesheet ? [options.stylesheet] : []),
    ``,
    scrollTrigger
      ? `gsap.registerPlugin(useGSAP, CustomEase, ScrollTrigger);`
      : `gsap.registerPlugin(useGSAP, CustomEase);`,
    ``,
    ...gsapEaseLines(plan, options.ts),
    `export default function ${name}() {`,
    options.ts ? `  const scope = useRef<HTMLElement>(null);` : `  const scope = useRef(null);`,
    ``,
    `  // useGSAP scopes selectors to this component and reverts every style on unmount.`,
    `  useGSAP(`,
    `    () => {`,
    ...selectorLines(options.ts, usesStagger(plan), gsapUsesShape(plan), indent),
    `${indent}const reduced = ${REDUCED_MOTION};`,
    ...gsapSetLines(plan, indent),
    ``,
    `${indent}const timeline = gsap.timeline();`,
    ...gsapTweenLines(plan.load, "timeline", indent, options.ts),
    ...plan.interactions.flatMap((interaction) => [
      ``,
      `${indent}${triggerComment(project, interaction.trigger)}`,
      `${indent}const ${names.get(interaction.id)} = gsap.timeline({ paused: true });`,
      ...gsapTweenLines(interaction, names.get(interaction.id)!, indent, options.ts),
    ]),
    ``,
    `${indent}// Respect reduced motion: show the finished state without animating.`,
    `${indent}if (reduced) timeline.progress(1);`,
    ...(wiring.length > 0
      ? [
          ``,
          nodeLine(options.ts, indent, "scope.current!"),
          ...wired.lines,
          ...(wired.cleanup.length > 0
            ? [``, `${indent}return () => ${wired.cleanup[0]!.replace(/;$/, "")};`]
            : []),
        ]
      : []),
    `    },`,
    `    { scope },`,
    `  );`,
    ``,
    ...render(project, options.classes),
    `}`,
    ``,
  ].join("\n");
}

/**
 * A function component that plays the load sequence on mount and stops it on unmount; hover and
 * click sequences play from their triggers.
 */
export function reactMotionComponent(project: Project, options: ComponentOptions): string {
  const name = componentName(project.project.name);
  const plan = motionPlan(project);
  const names = timelineNames(plan.interactions);
  const wiring = plan.interactions.map((i) => ({ trigger: i.trigger, name: names.get(i.id)! }));
  const stagger = motionUsesStagger(plan);
  const { scroll, view } = interactionImports(project);
  const wired = wiringLines(wiring, {
    runtime: MOTION_INTERACTIONS,
    ts: options.ts,
    lookup: "node",
    indent: "    ",
    context: false,
    section: options.ts
      ? "(scope.current as HTMLElement).parentElement!"
      : "scope.current.parentElement",
  });
  const imports = [
    ...(view ? ["inView"] : []),
    ...(scroll ? ["scroll"] : []),
    ...(stagger ? ["stagger"] : []),
    ...(options.ts && wiring.length > 0 ? ["type AnimationPlaybackControls"] : []),
    "useAnimate",
  ];
  const indent = "    ";
  return [
    `import { ${imports.join(", ")} } from "motion/react";`,
    `import { useEffect } from "react";`,
    ...(options.stylesheet ? [options.stylesheet] : []),
    ``,
    ...motionMixerLines(plan, options.ts),
    ...(plan.usesSpring ? springHelperLines(options.ts) : []),
    `export default function ${name}() {`,
    `  const [scope, animate] = useAnimate();`,
    ``,
    `  useEffect(() => {`,
    ...selectorLines(options.ts, motionStaggerUse(plan), motionUsesShape(plan), indent),
    `${indent}const reduced = ${REDUCED_MOTION};`,
    `${indent}// useAnimate scopes selectors to this component.`,
    `${indent}const timeline = animate(`,
    ...motionSequenceLines(plan.load, `${indent}  `),
    `${indent});`,
    ...plan.interactions.flatMap((interaction) => [
      ``,
      `${indent}${triggerComment(project, interaction.trigger)}`,
      `${indent}const ${names.get(interaction.id)} = animate(`,
      ...motionSequenceLines(interaction, `${indent}  `).map((line, i, all) =>
        i === all.length - 1 ? `${line},` : line,
      ),
      `${indent}  { autoplay: false },`,
      `${indent});`,
    ]),
    ``,
    `${indent}// Respect reduced motion: show the finished state without animating.`,
    `${indent}if (reduced) timeline.complete();`,
    ...(wiring.length > 0
      ? [
          ``,
          nodeLine(options.ts, indent, "(scope.current as HTMLElement)"),
          ...wired.lines,
          ``,
          `${indent}return () => {`,
          ...wired.cleanup.map((line) => `${indent}  ${line}`),
          `${indent}  timeline.stop();`,
          ...wiring.map((w) => `${indent}  ${w.name}.stop();`),
          `${indent}};`,
        ]
      : [`${indent}return () => timeline.stop();`]),
    `  }, [animate]);`,
    ``,
    ...render(project, options.classes),
    `}`,
    ``,
  ].join("\n");
}

/**
 * A function component that plays the Web Animations module (ADR 0022) on its stage once it's
 * mounted: the mountable module's play(), in the same file, whose result the effect returns.
 */
export function reactWaapiComponent(project: Project, options: ComponentOptions): string {
  const name = componentName(project.project.name);
  const play = waapiModule(project, options.ts, true).replace(
    "export function play(",
    "function play(",
  );
  return [
    `import { useEffect, useRef } from "react";`,
    ...(options.stylesheet ? [options.stylesheet] : []),
    ``,
    play.trimEnd(),
    ``,
    `export default function ${name}() {`,
    options.ts ? `  const scope = useRef<HTMLElement>(null);` : `  const scope = useRef(null);`,
    ``,
    `  // Plays once the stage is on the page; the function play() returns stops it on unmount.`,
    options.ts
      ? `  useEffect(() => play(scope.current!), []);`
      : `  useEffect(() => play(scope.current), []);`,
    ``,
    ...render(project, options.classes),
    `}`,
    ``,
  ].join("\n");
}

/**
 * A function component for CSS keyframes exports (ADR 0023): its stylesheet plays the animation.
 * Only a project with triggered timelines gets the script's play(), run in an effect.
 */
export function reactKeyframesComponent(project: Project, options: ComponentOptions): string {
  const name = componentName(project.project.name);
  const script = keyframesNeedScript(project);
  const play = script
    ? keyframesModule(project, options.ts, true).replace("export function play(", "function play(")
    : null;
  return [
    ...(script ? [`import { useEffect, useRef } from "react";`] : []),
    ...(options.stylesheet ? [options.stylesheet] : []),
    ...(options.animation ? [options.animation] : []),
    ``,
    ...(play ? [play.trimEnd(), ``] : []),
    `export default function ${name}() {`,
    ...(script
      ? [
          options.ts
            ? `  const scope = useRef<HTMLElement>(null);`
            : `  const scope = useRef(null);`,
          ``,
          `  // The stylesheet plays the load animation; play() plays the triggered timelines.`,
          options.ts
            ? `  useEffect(() => play(scope.current!), []);`
            : `  useEffect(() => play(scope.current), []);`,
          ``,
        ]
      : []),
    `  return (`,
    ...stageMarkup(project, "jsx", options.classes, {
      tag: "section",
      ...(script && { extra: " ref={scope}" }),
    }).map((line) => `    ${line}`),
    `  );`,
    `}`,
    ``,
  ].join("\n");
}
