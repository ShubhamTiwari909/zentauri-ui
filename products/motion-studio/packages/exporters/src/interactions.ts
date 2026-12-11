import type { Project, Trigger } from "@motion-studio/core";

/**
 * Code shared by both engines' exports: the spring easing, names for interaction timelines, and
 * the event wiring that plays them.
 */

/**
 * The spring as exported code: the same closed-form spring as core's springPosition, written
 * out so the export needs nothing from Motion Studio. Every engine eases with this function, so
 * the export moves exactly as the preview does.
 */
export function springHelperLines(ts: boolean): string[] {
  const n = ts ? ": number" : "";
  return [
    `// A damped spring from 0 to 1, starting at rest, as the editor previews it: Motion's`,
    `// stiffness, damping and mass, running in real time over a segment \`duration\` seconds long.`,
    `function spring(stiffness${n}, damping${n}, mass${n}, duration${n}) {`,
    `  const w0 = Math.sqrt(stiffness / mass);`,
    `  const zeta = damping / (2 * Math.sqrt(stiffness * mass));`,
    `  const position = (t${n}) => {`,
    `    if (zeta < 1) {`,
    `      const wd = w0 * Math.sqrt(1 - zeta * zeta);`,
    `      return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));`,
    `    }`,
    `    if (zeta === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);`,
    `    const root = w0 * Math.sqrt(zeta * zeta - 1);`,
    `    const r1 = -zeta * w0 + root;`,
    `    const r2 = -zeta * w0 - root;`,
    `    return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);`,
    `  };`,
    `  return (p${n}) => (p <= 0 ? 0 : p >= 1 ? 1 : position(p * duration));`,
    `}`,
    ``,
  ];
}

/** `spring(170, 26, 1, 0.6)`: a call to the helper above. */
export const springCall = (
  { stiffness, damping, mass }: { stiffness: number; damping: number; mass: number },
  duration: number,
) => `spring(${stiffness}, ${damping}, ${mass}, ${duration})`;

/** Identifiers the generated modules already use; a timeline can't be named any of these. */
const RESERVED = new Set([
  "animate",
  "back",
  "context",
  "destroy",
  "ease",
  "el",
  "forward",
  "gsap",
  "kids",
  "listeners",
  "mixSrgb",
  "node",
  "on",
  "onPress",
  "reduced",
  "replay",
  "scope",
  "ScrollTrigger",
  "scroll",
  "inView",
  "stops",
  "shape",
  "section",
  "spring",
  "stage",
  "stagger",
  "timeline",
  "toggle",
]);

/** "Lift card" → "liftCard": a variable name per interaction timeline, unique and not reserved. */
export function timelineNames(timelines: { id: string; name: string }[]): Map<string, string> {
  const names = new Map<string, string>();
  const taken = new Set(RESERVED);
  for (const timeline of timelines) {
    const words = timeline.name.match(/[A-Za-z0-9]+/g) ?? [];
    let base = words
      .map((word, i) =>
        i === 0 ? word.toLowerCase() : word[0]!.toUpperCase() + word.slice(1).toLowerCase(),
      )
      .join("");
    if (!base || /^[0-9]/.test(base)) base = `interaction${base}`;
    let name = base;
    for (let n = 2; taken.has(name); n++) name = `${base}${n}`;
    taken.add(name);
    names.set(timeline.id, name);
  }
  return names;
}

const layerName = (project: Project, id: string) =>
  JSON.stringify(project.elements.find((element) => element.id === id)?.name ?? id);

/** The comment above an interaction timeline, saying what plays it. */
export function triggerComment(project: Project, trigger: Trigger): string {
  switch (trigger.type) {
    case "hover":
      return `// Hover on ${layerName(project, trigger.target)}: plays on enter, reverses on leave.`;
    case "click":
      return trigger.action === "restart"
        ? `// Click on ${layerName(project, trigger.target)}: plays from the start on every click.`
        : `// Click on ${layerName(project, trigger.target)}: each click plays it forward, then back.`;
    case "scroll":
      return `// Scroll past ${layerName(project, trigger.target)}: its progress follows the page's scroll.`;
    case "view":
      return trigger.once
        ? `// ${layerName(project, trigger.target)} in view: plays the first time it comes into view.`
        : `// ${layerName(project, trigger.target)} in view: plays while it's in view, back when it leaves.`;
    case "pin":
      return `// Pinned: the animation stays at the top of the window for ${trigger.length} windows of scroll while this plays.`;
    default:
      return `// Plays on load.`;
  }
}

export type Wiring = { trigger: Trigger; name: string }[];

export const percent = (fraction: number) => `${Number((fraction * 100).toFixed(2))}%`;

/** Which helpers a project's interactions need. */
export type InteractionNeeds = {
  forward: boolean;
  back: boolean;
  toggle: boolean;
  restart: boolean;
};

export type ScrollWiringOptions = {
  ts: boolean;
  /** Finds an element by id: `el` in a page, a scoped query in a component. */
  lookup: string;
  /** The pinned section (the stage's sticky wrapper), as an expression. */
  section: string;
  /** The page wraps its timelines in a context that destroy() reverts (GSAP's gsap.context). */
  context: boolean;
};

/**
 * How an engine plays interaction timelines in exported code (ADR 0020): its helpers that play
 * a timeline forward, back, toggled or from the start, each honouring reduced motion, and what
 * plays scroll, in-view and pinned timelines. The rest of the wiring is the same for every
 * engine.
 */
export type InteractionRuntime = {
  /** The type of an interaction timeline, for TypeScript. */
  timelineType: string;
  /** Does its replay helper play through forward()? */
  replayUsesForward: boolean;
  /** The helpers, given what the project needs and the parameter's type annotation (or ""). */
  helpers(needs: InteractionNeeds, annotation: string): string[];
  /** Lines that play the scroll, in-view and pinned timelines, and the calls that stop them. */
  scrolling(wiring: Wiring, options: ScrollWiringOptions): { lines: string[]; cleanup: string[] };
};

export type WiringOptions = {
  runtime: InteractionRuntime;
  ts: boolean;
  /** Finds an element by id: `el` in a page, a scoped query in a component. */
  lookup: string;
  indent: string;
  /** The page wraps its timelines in a context that destroy() reverts. */
  context: boolean;
  /** The pinned section (the stage's sticky wrapper), as an expression. */
  section?: string;
};

/**
 * Everything that plays the interaction timelines: the engine's helpers that play them forward
 * and back, listeners for hover and click, and the engine's own scroll and in-view wiring. Only
 * what a project needs is written. `cleanup` holds the calls that undo it all (the listeners hang
 * off one AbortController).
 */
export function wiringLines(
  wiring: Wiring,
  options: WiringOptions,
): { lines: string[]; cleanup: string[] } {
  const { runtime, ts, lookup, indent } = options;
  if (wiring.length === 0) return { lines: [], cleanup: [] };
  const has = (test: (trigger: Trigger) => boolean) => wiring.some((w) => test(w.trigger));
  const hover = has((t) => t.type === "hover");
  const toggle = has((t) => t.type === "click" && t.action === "toggle");
  const restart = has((t) => t.type === "click" && t.action === "restart");
  const viewBack = has((t) => t.type === "view" && !t.once);
  const viewOnce = has((t) => t.type === "view" && t.once);
  const click = toggle || restart;
  const needs: InteractionNeeds = {
    forward: hover || toggle || viewBack || viewOnce || (restart && runtime.replayUsesForward),
    back: hover || toggle || viewBack,
    toggle,
    restart,
  };

  const lines = [
    `// Interactions. Under reduced motion they jump to their end or start instead of animating.`,
    ...runtime.helpers(needs, ts ? `: ${runtime.timelineType}` : ""),
  ];
  const cleanup: string[] = [];

  if (hover || click) {
    lines.push(
      `const listeners = new AbortController();`,
      ts
        ? `const on = (id: string, type: string, handler: (event: Event) => void) =>`
        : `const on = (id, type, handler) =>`,
      `  ${lookup}(id).addEventListener(type, handler, { signal: listeners.signal });`,
    );
    if (click) {
      lines.push(
        `// A clickable layer is a button: Enter and Space press it too.`,
        ts
          ? `const onPress = (id: string, handler: () => void) => {`
          : `const onPress = (id, handler) => {`,
        `  on(id, "click", handler);`,
        `  on(id, "keydown", (event) => {`,
        ts ? `    const { key } = event as KeyboardEvent;` : `    const { key } = event;`,
        `    if (key === "Enter" || key === " ") {`,
        `      event.preventDefault();`,
        `      handler();`,
        `    }`,
        `  });`,
        `};`,
      );
    }
    lines.push(``);
    for (const { trigger, name } of wiring) {
      if (trigger.type === "hover") {
        lines.push(`on("${trigger.target}", "pointerenter", () => forward(${name}));`);
        lines.push(`on("${trigger.target}", "pointerleave", () => back(${name}));`);
      } else if (trigger.type === "click") {
        lines.push(
          `onPress("${trigger.target}", () => ${trigger.action === "restart" ? "replay" : "toggle"}(${name}));`,
        );
      }
    }
    cleanup.push(`listeners.abort();`);
  }

  const scrolling = wiring.filter(
    (w) => w.trigger.type === "scroll" || w.trigger.type === "view" || w.trigger.type === "pin",
  );
  if (scrolling.length > 0) {
    if (hover || click) lines.push(``);
    const played = runtime.scrolling(scrolling, {
      ts,
      lookup,
      section: options.section ?? `stage.parentElement`,
      context: options.context,
    });
    lines.push(...played.lines);
    cleanup.push(...played.cleanup);
  }
  return { lines: lines.map((line) => (line ? `${indent}${line}` : line)), cleanup };
}

/** What a project's interactions import beyond the engine's core. */
export function interactionImports(project: Project) {
  const types = new Set(project.timelines.map((timeline) => timeline.trigger.type));
  // A pinned timeline plays by scroll too.
  return { scroll: types.has("scroll") || types.has("pin"), view: types.has("view") };
}

/** Elements that are click targets: exported as buttons (role, focus, keyboard). */
export const clickTargets = (project: Project) =>
  new Set(
    project.timelines.flatMap((timeline) =>
      timeline.trigger.type === "click" ? [timeline.trigger.target] : [],
    ),
  );
