import { depthLines } from "./depth";
import { controls } from "./behavior";
import type { Project } from "@motion-studio/core";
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
import {
  MOTION_INTERACTIONS,
  motionMixerLines,
  motionPlan,
  motionSequenceLines,
  motionUsesShape,
  motionStaggerUse,
  motionUsesStagger,
} from "./motion-code";
import { slug } from "./naming";
import { keyframesTriggered } from "./keyframes-code";
import {
  groupHelperLines,
  WAAPI_INTERACTIONS,
  waapiHelperLines,
  waapiPlan,
  waapiTimelineLines,
} from "./waapi-code";

export const REDUCED_MOTION = `window.matchMedia("(prefers-reduced-motion: reduce)").matches`;

/**
 * Find the stage on the page, then each element inside it by data-ms-id. A mountable module
 * (`mount`) gets its stage as play()'s parameter instead of looking it up.
 */
function lookupLines(
  project: Project,
  ts: boolean,
  stagger: { kids: boolean; pieces: boolean },
  shape: boolean,
  mount = false,
): string[] {
  const stage = `[data-ms-stage="${slug(project.project.name)}"]`;
  const id = ts ? "id: string" : "id";
  return [
    ...(mount
      ? []
      : [
          ts
            ? `const stage = document.querySelector<HTMLElement>('${stage}')!;`
            : `const stage = document.querySelector('${stage}');`,
        ]),
    ts
      ? 'const el = (id: string) => stage.querySelector<HTMLElement>(`[data-ms-id="${id}"]`)!;'
      : 'const el = (id) => stage.querySelector(`[data-ms-id="${id}"]`);',
    ...(stagger.kids
      ? [
          `// A staggered group animates its layers, in stacking order.`,
          `const kids = (${id}) => [...el(id).children];`,
        ]
      : []),
    ...(stagger.pieces
      ? [
          `// A split text animates its letters or words, in reading order.`,
          ts
            ? `const pieces = (id: string) => [...el(id).querySelectorAll<HTMLElement>("[data-ms-piece]")];`
            : `const pieces = (id) => [...el(id).querySelectorAll("[data-ms-piece]")];`,
        ]
      : []),
    ...(shape
      ? [
          `// A morphing path's outline is the d attribute of the <path> inside its layer.`,
          ts
            ? `const shape = (id: string) => el(id).querySelector("path")!;`
            : `const shape = (id) => el(id).querySelector("path");`,
        ]
      : []),
  ];
}

/**
 * A module's body as the page form or the mountable form (ADR 0021). The page form runs on
 * import, exports `timeline` and `destroy()`. The mountable form exports `play(stage)`, which a
 * component calls once mounted and which returns what stops it; nothing runs on import, so it
 * is safe to import where there is no page (server rendering in Nuxt and SvelteKit).
 */
function moduleText(
  prelude: string[],
  body: string[],
  stop: { comment: string; lines: string[] },
  ts: boolean,
  mount: boolean,
): string {
  if (!mount) {
    return [
      ...prelude,
      ...body,
      stop.comment,
      `export function destroy() {`,
      ...stop.lines.map((line) => `  ${line}`),
      `}`,
      ``,
    ].join("\n");
  }
  const indent = (line: string) => (line ? `  ${line}` : line);
  // Inside play(), the comment says what the returned function does.
  const comment = stop.comment.replace(/^\/\*\* (.*) \*\/$/, "// $1");
  return [
    ...prelude,
    `/**`,
    ` * Play the animation on its stage, the element with data-ms-stage. Call it once the element`,
    ` * is on the page; the function it returns stops the animation.`,
    ` */`,
    ts ? `export function play(stage: HTMLElement): () => void {` : `export function play(stage) {`,
    ...body.map(indent),
    `  ${comment}`,
    `  return () => {`,
    ...stop.lines.map((line) => `    ${line}`),
    `  };`,
    `}`,
    ``,
  ].join("\n");
}

/** The GSAP animation as an ES module: the page form for Vanilla and Astro, or mountable. */
export function gsapModule(project: Project, ts: boolean, mount = false): string {
  const plan = gsapPlan(project);
  const names = timelineNames(plan.interactions);
  const wiring = plan.interactions.map((i) => ({ trigger: i.trigger, name: names.get(i.id)! }));
  const { scroll, view } = interactionImports(project);
  const scrollTrigger = scroll || view;
  const wired = wiringLines(wiring, {
    runtime: GSAP_INTERACTIONS,
    ts,
    lookup: "el",
    indent: "",
    context: true,
    // A pinned stage sticks inside its section, the stage's parent.
    section: ts ? "stage.parentElement!" : "stage.parentElement",
  });
  const exported = mount ? "" : "export ";
  return moduleText(
    [
      `import { gsap } from "gsap";`,
      `import { CustomEase } from "gsap/CustomEase";`,
      ...(scrollTrigger ? [`import { ScrollTrigger } from "gsap/ScrollTrigger";`] : []),
      ``,
      scrollTrigger
        ? `gsap.registerPlugin(CustomEase, ScrollTrigger);`
        : `gsap.registerPlugin(CustomEase);`,
      ``,
      ...gsapEaseLines(plan, ts),
    ],
    [
      ...lookupLines(project, ts, usesStagger(plan), gsapUsesShape(plan), mount),
      `const reduced = ${REDUCED_MOTION};`,
      ``,
      ts ? `${exported}let timeline!: gsap.core.Timeline;` : `${exported}let timeline;`,
      ...plan.interactions.map((i) =>
        ts ? `let ${names.get(i.id)}!: gsap.core.Timeline;` : `let ${names.get(i.id)};`,
      ),
      ``,
      `// A context records every style GSAP sets, so ${mount ? "stopping" : "destroy()"} can remove them all.`,
      `const context = gsap.context(() => {`,
      ...gsapSetLines(plan, "  "),
      ``,
      `  timeline = gsap.timeline({ paused: true });`,
      ...gsapTweenLines(plan.load, "timeline", "  ", ts),
      ...plan.interactions.flatMap((interaction) => [
        ``,
        `  ${triggerComment(project, interaction.trigger)}`,
        `  ${names.get(interaction.id)} = gsap.timeline({ paused: true });`,
        ...gsapTweenLines(interaction, names.get(interaction.id)!, "  ", ts),
      ]),
      `});`,
      ``,
      `// Respect reduced motion: show the finished state without animating.`,
      `if (reduced) {`,
      `  timeline.progress(1);`,
      `} else {`,
      `  timeline.play();`,
      `}`,
      ``,
      ...wired.lines,
      ...(wiring.length > 0 ? [``] : []),
    ],
    {
      comment:
        wiring.length > 0
          ? `/** Stop the animations, remove every style they set and everything that plays them. */`
          : `/** Stop the animation and remove every style it set. */`,
      lines: [...wired.cleanup, `context.revert();`],
    },
    ts,
    mount,
  );
}

/** The Motion animation as an ES module: the page form for Vanilla and Astro, or mountable. */
export function motionModule(project: Project, ts: boolean, mount = false): string {
  const plan = motionPlan(project);
  const names = timelineNames(plan.interactions);
  const wiring = plan.interactions.map((i) => ({ trigger: i.trigger, name: names.get(i.id)! }));
  const stagger = motionUsesStagger(plan);
  const { scroll, view } = interactionImports(project);
  const wired = wiringLines(wiring, {
    runtime: MOTION_INTERACTIONS,
    ts,
    lookup: "el",
    indent: "",
    context: false,
    section: ts ? "stage.parentElement!" : "stage.parentElement",
  });
  const imports = [
    "animate",
    ...(view ? ["inView"] : []),
    ...(scroll ? ["scroll"] : []),
    ...(stagger ? ["stagger"] : []),
    ...(ts && wiring.length > 0 ? ["type AnimationPlaybackControls"] : []),
  ];
  const exported = mount ? "" : "export ";
  return moduleText(
    [
      `import { ${imports.join(", ")} } from "motion";`,
      ``,
      ...motionMixerLines(plan, ts),
      ...(plan.usesSpring ? springHelperLines(ts) : []),
    ],
    [
      ...lookupLines(project, ts, motionStaggerUse(plan), motionUsesShape(plan), mount),
      `const reduced = ${REDUCED_MOTION};`,
      ``,
      `${exported}const timeline = animate(`,
      ...motionSequenceLines(plan.load, "  ").map((line, i, all) =>
        i === all.length - 1 ? `${line},` : line,
      ),
      `  { autoplay: false },`,
      `);`,
      ...plan.interactions.flatMap((interaction) => [
        ``,
        triggerComment(project, interaction.trigger),
        `const ${names.get(interaction.id)} = animate(`,
        ...motionSequenceLines(interaction, "  ").map((line, i, all) =>
          i === all.length - 1 ? `${line},` : line,
        ),
        `  { autoplay: false },`,
        `);`,
      ]),
      ``,
      `// Respect reduced motion: show the finished state without animating.`,
      `if (reduced) {`,
      `  timeline.complete();`,
      `} else {`,
      `  timeline.play();`,
      `}`,
      ``,
      ...wired.lines,
      ...(wiring.length > 0 ? [``] : []),
    ],
    {
      comment:
        wiring.length > 0
          ? `/** Stop the animations, return every element to its starting state and remove what plays them. */`
          : `/** Stop the animation and return every element to its starting state. */`,
      lines: [...wired.cleanup, `timeline.cancel();`, ...wiring.map((w) => `${w.name}.cancel();`)],
    },
    ts,
    mount,
  );
}

/**
 * The Web Animations animation as an ES module (ADR 0022): the page form for Vanilla and Astro,
 * or mountable. It needs no package: the browser's own animations play it.
 */
export function waapiModule(project: Project, ts: boolean, mount = false): string {
  const depth = depthLines(project);
  const hasControls = controls(project).length > 0;
  const plan = waapiPlan(project);
  const names = timelineNames(plan.interactions);
  const wiring = plan.interactions.map((i) => ({ trigger: i.trigger, name: names.get(i.id)! }));
  const wired = wiringLines(wiring, {
    runtime: WAAPI_INTERACTIONS,
    ts,
    lookup: "el",
    indent: "",
    context: false,
    section: ts ? "stage.parentElement!" : "stage.parentElement",
  });
  const shape = [plan.load, ...plan.interactions].some((timeline) =>
    timeline.animations.some((animation) => animation.path),
  );
  const lookup = (id: string, path: boolean) => (path ? `shape(${id})` : `el(${id})`);
  const exported = mount ? "" : "export ";
  return moduleText(
    [
      `// The browser's own animation engine, the Web Animations API: there is nothing to install.`,
      ``,
      ...(hasControls ? ['import { activate as mountControls } from "./behavior.js";'] : []),
      ...waapiHelperLines(plan, ts),
    ],
    [
      ...lookupLines(project, ts, { kids: false, pieces: false }, shape, mount),
      ...depth.prepare,
      ...(hasControls ? ["const stopControls=mountControls(el);"] : []),
      `const reduced = ${REDUCED_MOTION};`,
      ``,
      `${exported}const timeline = group(${Math.max(plan.load.duration, project.depth?.durationMs ?? 0)}, [`,
      ...depth.animations,
      ...waapiTimelineLines(plan, plan.load, "  ", lookup),
      `]);`,
      ...(project.depth
        ? [
            'const media = matchMedia("(prefers-reduced-motion: reduce)");',
            "function onMotionChange(){if(media.matches){timeline.pause();timeline.seek(timeline.duration);}}",
            'media.addEventListener("change", onMotionChange);',
          ]
        : []),
      ...plan.interactions.flatMap((interaction) => [
        ``,
        triggerComment(project, interaction.trigger),
        `const ${names.get(interaction.id)} = group(${interaction.duration}, [`,
        ...waapiTimelineLines(plan, interaction, "  ", lookup),
        `]);`,
      ]),
      ``,
      `// Respect reduced motion: show the finished state without animating.`,
      `if (reduced) {`,
      `  timeline.seek(timeline.duration);`,
      `} else {`,
      `  timeline.play();`,
      `}`,
      ``,
      ...wired.lines,
      ...(wiring.length > 0 ? [``] : []),
    ],
    {
      comment:
        wiring.length > 0
          ? `/** Stop the animations and everything that plays them: the elements go back to their own styles. */`
          : `/** Stop the animation: the elements go back to their own styles. */`,
      lines: [
        ...depth.cleanup,
        ...(hasControls ? ["stopControls();"] : []),
        ...wired.cleanup,
        `timeline.cancel();`,
        ...wiring.map((w) => `${w.name}.cancel();`),
      ],
    },
    ts,
    mount,
  );
}

/**
 * The CSS keyframes script (ADR 0023): only for a project with hover, click, scroll or in-view
 * timelines, whose CSS animations wait paused. It finds each timeline's animations by the name
 * their @keyframes share and plays them with group(), as Web Animations exports do. Load
 * timelines need nothing from it.
 */
export function keyframesModule(project: Project, ts: boolean, mount = false): string {
  const triggered = keyframesTriggered(project);
  const wiring = triggered.map(({ timeline, name }) => ({ trigger: timeline.trigger, name }));
  const wired = wiringLines(wiring, {
    runtime: WAAPI_INTERACTIONS,
    ts,
    lookup: "el",
    indent: "",
    context: false,
    section: ts ? "stage.parentElement!" : "stage.parentElement",
  });
  return moduleText(
    [
      `// The stylesheet plays the load animation by itself. This script plays the rest: each`,
      `// triggered timeline's CSS animations wait paused, and it plays them as one.`,
      ``,
      ...groupHelperLines(ts),
    ],
    [
      ...lookupLines(project, ts, { kids: false, pieces: false }, false, mount),
      `const reduced = ${REDUCED_MOTION};`,
      `/** A timeline's CSS animations, found by the name their @keyframes share. */`,
      ts ? `const animationsOf = (prefix: string) =>` : `const animationsOf = (prefix) =>`,
      `  stage`,
      `    .getAnimations({ subtree: true })`,
      `    .filter((animation) => animation instanceof CSSAnimation && animation.animationName.startsWith(prefix));`,
      ...triggered.flatMap(({ timeline, name, prefix }) => [
        ``,
        triggerComment(project, timeline.trigger),
        `const ${name} = group(${timeline.duration}, animationsOf(${JSON.stringify(prefix)}));`,
      ]),
      ``,
      ...wired.lines,
      ``,
    ],
    {
      comment: `/** Stop playing the triggered timelines: remove what plays them. The stylesheet keeps the rest. */`,
      lines: wired.cleanup,
    },
    ts,
    mount,
  );
}
