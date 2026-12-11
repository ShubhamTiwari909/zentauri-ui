import type { ExportImageAssets } from "./types";
import { isInteractive, type Project, type Timeline } from "@motion-studio/core";
import type { ProjectLayout, Target } from "./targets/types";

const LANGUAGE = { js: "JavaScript", ts: "TypeScript" };

/** Does the engine load a package at runtime? The Web Animations API doesn't. */
const loads = (target: Target) => target.engine.packages(target.framework.runtime).length > 0;

/** Where a scroll point sits on its layer, named ("the top of Card") or as "its" for the end. */
function layerPoint(at: number, layer: string | null) {
  const edge = at === 0 ? "top" : at === 1 ? "bottom" : at === 0.5 ? "middle" : null;
  if (edge) return layer === null ? `its ${edge}` : `the ${edge} of ${layer}`;
  return `the point ${Math.round(at * 100)}% of the way down ${layer ?? "it"}`;
}

/** Where a scroll line sits in the window. */
function windowLine(at: number) {
  if (at === 0) return "the top of the window";
  if (at === 1) return "the bottom of the window";
  if (at === 0.5) return "the middle of the window";
  return `${Math.round(at * 100)}% of the way down the window`;
}

/** One sentence on when a timeline plays, in the words of the editor's trigger row. */
function whenItPlays(project: Project, timeline: Timeline): string {
  const name = `**${timeline.name}**`;
  const trigger = timeline.trigger;
  const layer = (id: string) => project.elements.find((element) => element.id === id)?.name ?? id;
  switch (trigger.type) {
    case "load":
      return `${name} plays once on load.`;
    case "hover":
      return `${name} plays while the pointer is over ${layer(trigger.target)}, and reverses when it leaves.`;
    case "click":
      return trigger.action === "restart"
        ? `${name} plays from the start each time ${layer(trigger.target)} is clicked.`
        : `${name} plays when ${layer(trigger.target)} is clicked, and back on the next click. Enter and Space press it too.`;
    case "scroll":
      return `${name} follows the page's scroll: it starts when ${layerPoint(trigger.start[0], layer(trigger.target))} reaches ${windowLine(trigger.start[1])}, and ends when ${layerPoint(trigger.end[0], null)} reaches ${windowLine(trigger.end[1])}.`;
    case "view": {
      const inset =
        trigger.inset > 0
          ? ` (less ${Math.round(trigger.inset * 100)}% of the window's height at the top and bottom)`
          : "";
      return trigger.once
        ? `${name} plays the first time ${layer(trigger.target)} comes into view${inset}.`
        : `${name} plays while ${layer(trigger.target)} is in view${inset}, and reverses when it leaves.`;
    }
    case "pin":
      return `${name} pins the animation to the top of the window for ${trigger.length} ${trigger.length === 1 ? "window" : "windows"} of scroll, and plays across them.`;
  }
}

/** For a project with interactions: every timeline that animates something, and when it plays. */
function whatPlays(project: Project) {
  const timelines = project.timelines.filter((timeline) => timeline.tracks.length > 0);
  const scrolls = project.timelines.some((timeline) =>
    ["scroll", "view", "pin"].includes(timeline.trigger.type),
  );
  return [
    `## What plays`,
    ``,
    ...timelines.map((timeline) => `- ${whenItPlays(project, timeline)}`),
    ...(scrolls
      ? [
          ``,
          `The page gives the animation a window's height of room above and below, so it can scroll in and out.`,
        ]
      : []),
    ``,
  ];
}

/** "`a`", "`a` and `b`", "`a`, `b` and `c`". */
const list = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? "");

function useItElsewhere(
  project: Project,
  target: Target,
  layout: ProjectLayout,
  install: string[],
) {
  const files = list(layout.copy.map((path) => `\`${path}\``));
  const steps = [
    ...(install.length > 0 ? [`Install the engine: \`npm install ${install.join(" ")}\``] : []),
    ...(layout.copyMarkup
      ? [
          `Copy ${layout.copyMarkup} into your page.`,
          `Copy ${files}, and load ${layout.copy.length > 1 ? "them" : "it"} from your page as \`index.html\` does${layout.buildFree && loads(target) ? ", after the import map that loads the engine" : ""}.`,
        ]
      : [`Copy ${files}.`]),
    ...(target.styling.readmeStep ? [target.styling.readmeStep] : []),
  ];
  const lines = [
    `## Use it in your own project`,
    ``,
    ...steps.map((step, index) => `${index + 1}. ${step}`),
  ];
  const usage = target.framework.usage(project);
  if (usage.length > 0) lines.push(``, ...usage);
  return lines;
}

export function generateReadme(
  project: Project,
  target: Target,
  layout: ProjectLayout,
  install: string[],
  imageAssets?: ExportImageAssets,
): string {
  const interactive = project.timelines.some(isInteractive);
  const cleanup = target.engine.cleanup(target.framework.runtime, interactive);
  // CSS keyframes with only load timelines: no script at all.
  const script = target.engine.script(project);
  const framework = script
    ? target.framework.label
    : (target.framework.scriptFreeLabel ?? target.framework.label);
  const run = layout.buildFree
    ? [
        `## Run it`,
        ``,
        "```bash",
        `npm install`,
        `npm run dev`,
        "```",
        ``,
        !script
          ? `Or open \`index.html\` in a browser: there is no script, nothing to build and nothing to load. The browser plays the animation from its stylesheet.`
          : loads(target)
            ? `Or serve this folder with any static server and open \`index.html\`: ES modules don't load from \`file://\`. There is nothing to build. The engine loads from jsDelivr through the import map in \`index.html\`.`
            : `Or serve this folder with any static server and open \`index.html\`: ES modules don't load from \`file://\`. There is nothing to build or load: the browser's own animation engine plays it.`,
      ]
    : [
        `## Run it`,
        ``,
        "```bash",
        `npm install`,
        `npm run dev`,
        "```",
        ``,
        `\`npm run build\` writes a static site to \`dist/\`${target.ts ? ", after type-checking" : ""}; \`npm run preview\` serves it.`,
      ];

  return [
    `# ${project.project.name}`,
    ``,
    `Exported from Motion Studio: ${framework}, styled with ${target.styling.label}, animated with ${target.engine.label}, written in ${LANGUAGE[target.options.language]}. ${cleanup}`,
    ``,
    ...(interactive ? whatPlays(project) : []),
    ...run,
    ``,
    ...useItElsewhere(project, target, layout, install),
    ``,
    ...(imageAssets && imageAssets.files.length > 0
      ? [
          `## Images`,
          ``,
          layout.buildFree
            ? `Copy the image assets alongside the HTML and keep their relative paths.`
            : `Copy the image assets under your project's public directory, preserving their paths. The animation loads them from the site's root.`,
          ``,
        ]
      : []),
    ...(imageAssets?.kept.length
      ? [`External or unsupported image sources are retained as written in the generated code.`, ``]
      : []),
    `## Files`,
    ``,
    ...layout.files.map((file) => `- \`${file.path}\`: ${file.note}`),
    ...(imageAssets?.files.map((asset) => `- \`${asset.path}\`: An image used by the animation.`) ??
      []),
    ``,
    interactive
      ? `Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.`
      : `Visitors who ask for reduced motion see the finished state without animation.`,
    ``,
  ].join("\n");
}
