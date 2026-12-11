import {
  animatedByElement,
  FILTER_VARS,
  filterCss,
  isSplit,
  textSplit,
  RENDER_DEFAULTS,
  staticCss,
  type CssDeclaration,
  type MotionElement,
  type Project,
} from "@motion-studio/core";
import { planMotionSequence } from "@motion-studio/engines";
import { clickTargets } from "./interactions";
import { slug } from "./naming";

/**
 * Class names carry the project's name (ADR 0014), so two exports on one page keep their own
 * rules and re-exporting a project gives the same names: `ms-hero-entrance` for the stage,
 * `ms-hero-entrance__headline` for a layer, `ms-hero-entrance--pin` for a pinned section.
 * Element ids never contain "__" and slugs never contain "--", so the three can't collide.
 */
export const stageClass = (project: Project) => `ms-${slug(project.project.name)}`;
export const elementClass = (project: Project, id: string) => `${stageClass(project)}__${id}`;
export const pinClass = (project: Project) => `${stageClass(project)}--pin`;

/**
 * Split text (schema v6): every letter or word is a piece, an inline box the engines can move;
 * letters sit in a word box that doesn't break; the whole text is kept for screen readers.
 */
export const pieceClass = (project: Project) => `${stageClass(project)}--piece`;
export const wordClass = (project: Project) => `${stageClass(project)}--word`;
export const srClass = (project: Project) => `${stageClass(project)}--sr`;

/** The filters a split text's pieces play: pieces read them through variables (ADR 0016). */
export function pieceFilters(project: Project, textId?: string): Set<string> {
  const filters = new Set<string>();
  for (const [id, properties] of animatedByElement(project)) {
    const [owner] = id.split("__");
    if (!id.includes("__") || (textId !== undefined && owner !== textId)) continue;
    for (const property of properties) if (property in FILTER_VARS) filters.add(property);
  }
  return filters;
}

export const pieceCss = (filters: ReadonlySet<string>): CssDeclaration[] => {
  const filter = filterCss(undefined, filters);
  return [
    ["display", "inline-block"],
    ...(filter ? ([["filter", filter]] as CssDeclaration[]) : []),
  ];
};
export const WORD_CSS: CssDeclaration[] = [
  ["display", "inline-block"],
  ["white-space", "nowrap"],
];
/** Visually hidden, still read: the standard screen-reader-only rules. */
export const SR_CSS: CssDeclaration[] = [
  ["position", "absolute"],
  ["width", "1px"],
  ["height", "1px"],
  ["padding", "0"],
  ["margin", "-1px"],
  ["overflow", "hidden"],
  ["clip", "rect(0, 0, 0, 0)"],
  ["white-space", "nowrap"],
  ["border-width", "0"],
];

const px = (value: number) => (value === 0 ? "0" : `${value}px`);

/**
 * The shared static look (core's staticCss), as CSS rules; a click target shows a pointer. An
 * animated filter reads its CSS variable, so `animated` lists what plays on the element.
 */
const elementRules = (
  element: MotionElement,
  clickable: boolean,
  animated: ReadonlySet<string> | undefined,
) => [
  ...staticCss(element, animated).map(([property, value]) => `${property}: ${value};`),
  ...(clickable ? ["cursor: pointer;"] : []),
];

const block = (selector: string, rules: string[]) => `${selector} {\n  ${rules.join("\n  ")}\n}`;

export type CssOptions = {
  /** A whole page centres the stage on the body; a component styles only itself. */
  page: boolean;
  /** Motion renders on its next frame, so its exports start elements at their first keyframe in CSS. */
  startingState: boolean;
};

/** CSS transform for starting values, in Motion's order (translate, scale, rotate). */
function startingTransform(values: Record<string, number | string>) {
  const parts: string[] = [];
  if (typeof values.x === "number" || typeof values.y === "number") {
    parts.push(`translate(${px(Number(values.x ?? 0))}, ${px(Number(values.y ?? 0))})`);
  }
  if (typeof values.scale === "number") parts.push(`scale(${values.scale})`);
  if (typeof values.rotate === "number") parts.push(`rotate(${values.rotate}deg)`);
  return parts.join(" ");
}

/**
 * Each animated element's first keyframe as CSS declarations: what Motion exports show before
 * Motion's first frame, so nothing flashes.
 */
export function startingState(project: Project): Map<string, CssDeclaration[]> {
  const starts = new Map<string, Record<string, number | string>>();
  const plan = planMotionSequence(project);
  // Interaction timelines rest at their first keyframe too, until their trigger plays them.
  for (const track of [plan.load, ...plan.interactions].flatMap((timeline) => timeline.tracks)) {
    for (const id of track.stagger?.children ?? [track.target]) {
      const values = starts.get(id) ?? {};
      values[track.property] = track.values[0]!;
      starts.set(id, values);
    }
  }
  return new Map(
    [...starts].map(([id, values]) => {
      const css: CssDeclaration[] = [];
      if (values.opacity !== undefined) css.push(["opacity", String(values.opacity)]);
      if (values.backgroundColor !== undefined)
        css.push(["background-color", String(values.backgroundColor)]);
      // CSS variables: a path's drawn share, and filters (schema v6).
      for (const [property, value] of Object.entries(values)) {
        if (property.startsWith("--ms-")) css.push([property, String(value)]);
      }
      const transform = startingTransform(values);
      if (transform) css.push(["transform", transform]);
      return [id, css];
    }),
  );
}

/** The stage: the artboard, clipped, in the default font. */
/** The pinned timeline's length in windows, when the project pins (schema v5). */
export const pinLength = (project: Project): number | null => {
  const pin = project.timelines.find((t) => t.trigger.type === "pin")?.trigger;
  return pin?.type === "pin" ? pin.length : null;
};

/** The section a pinned stage sticks in: one window tall, plus the pin's length. */
export const pinSectionCss = (length: number): CssDeclaration[] => [
  ["height", `calc(100vh * ${1 + length})`],
];

export const stageCss = (project: Project): CssDeclaration[] => [
  // A pinned stage sticks to the top of the window while its section scrolls past.
  ...(pinLength(project) === null
    ? ([["position", "relative"]] as CssDeclaration[])
    : ([
        ["position", "sticky"],
        ["top", "0"],
      ] as CssDeclaration[])),
  ["width", px(project.project.width)],
  ["height", px(project.project.height)],
  // A page's own section styles mustn't resize the artboard (ADR 0014).
  ["max-width", "none"],
  ["padding", "0"],
  // Clip, not hidden: hidden makes the stage a scroll container, and native scroll timelines
  // (Motion's scroll() uses a ViewTimeline) would follow the stage, which never scrolls, instead
  // of the page.
  ["overflow", "clip"],
  ["font-family", RENDER_DEFAULTS.fontFamily],
];

/** Does anything play as the page scrolls (schema v5 scroll and in-view triggers)? */
export const scrolls = (project: Project) =>
  project.timelines.some(
    (t) => t.trigger.type === "scroll" || t.trigger.type === "view" || t.trigger.type === "pin",
  );

/**
 * A whole page centres the stage in the window. A page with scroll or in-view timelines also
 * gets a window's height of room above and below, so the animation can scroll in and out.
 */
export const pageBodyCss = (project: Project): CssDeclaration[] => [
  ["margin", "0"],
  ["min-height", "100vh"],
  ["display", "grid"],
  ["place-items", "center"],
  ...(scrolls(project) ? ([["padding", "100vh 0"]] as CssDeclaration[]) : []),
];

const rules = (css: CssDeclaration[]) => css.map(([property, value]) => `${property}: ${value};`);

/** Plain CSS for the stage and every element, one class per element. */
export function generateCss(project: Project, options: CssOptions): string {
  const clickable = clickTargets(project);
  const animated = animatedByElement(project);
  const split = project.elements.filter((element) => isSplit(project, element));
  const blocks = [
    ...(options.page
      ? [
          block("*, *::before, *::after", ["box-sizing: border-box;"]),
          block("body", rules(pageBodyCss(project))),
        ]
      : []),
    ...(pinLength(project) !== null
      ? [block(`.${pinClass(project)}`, rules(pinSectionCss(pinLength(project)!)))]
      : []),
    block(`.${stageClass(project)}`, rules(stageCss(project))),
    ...project.elements.map((element) =>
      block(
        `.${elementClass(project, element.id)}`,
        elementRules(element, clickable.has(element.id), animated.get(element.id)),
      ),
    ),
    ...(split.length > 0
      ? [
          block(`.${pieceClass(project)}`, rules(pieceCss(pieceFilters(project)))),
          ...(split.some((element) => textSplit(project, element.id) === "letter")
            ? [block(`.${wordClass(project)}`, rules(WORD_CSS))]
            : []),
          block(`.${srClass(project)}`, rules(SR_CSS)),
        ]
      : []),
  ];
  // A split text's pieces all start at the same first keyframe: one rule for each text's pieces.
  // A layer whose only first keyframe isn't CSS (a morphing path's outline is in its markup)
  // gets no rule: an empty one is noise, and Svelte warns about it.
  const starting = options.startingState
    ? [...startingState(project)].flatMap(([id, css]) => {
        if (css.length === 0) return [];
        if (!id.includes("__")) return [block(`.${elementClass(project, id)}`, rules(css))];
        const [owner, index] = id.split("__");
        return index === "0"
          ? [block(`.${elementClass(project, owner!)} [data-ms-piece]`, rules(css))]
          : [];
      })
    : [];
  const css = blocks.join("\n\n");
  return starting.length > 0
    ? `${css}\n\n/* Starting state: the first keyframe, held until the animation takes over. */\n${starting.join("\n\n")}\n`
    : `${css}\n`;
}
