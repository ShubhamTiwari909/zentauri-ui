import {
  animatedByElement,
  pieceId,
  staticCss,
  type CssDeclaration,
  type MotionElement,
  type Project,
} from "@motion-studio/core";
import {
  pageBodyCss,
  pieceCss,
  pieceFilters,
  pinLength,
  pinSectionCss,
  stageCss,
  startingState,
  WORD_CSS,
} from "./css";
import { clickTargets } from "./interactions";

/**
 * Tailwind v4 output: the same declarations as the plain CSS export, written as utility classes.
 * Each declaration becomes the idiomatic utility where one exists (`absolute`, `text-center`,
 * `font-bold`) and an arbitrary value otherwise (`left-[120px]`, `shadow-[0_8px_24px_0_#0003]`),
 * so the rendered CSS is the same as the plain CSS export's, value for value.
 */

/** Arbitrary values can't hold spaces: Tailwind reads underscores as spaces. */
const arbitrary = (value: string) => `[${value.replaceAll(", ", ",").replaceAll(" ", "_")}]`;

const WEIGHTS: Record<string, string> = {
  "100": "font-thin",
  "200": "font-extralight",
  "300": "font-light",
  "400": "font-normal",
  "500": "font-medium",
  "600": "font-semibold",
  "700": "font-bold",
  "800": "font-extrabold",
  "900": "font-black",
};

const size = (prefix: string, value: string) =>
  value === "0" ? `${prefix}-0` : `${prefix}-${arbitrary(value)}`;

function utility([property, value]: CssDeclaration): string[] {
  switch (property) {
    case "position":
      return [value];
    case "left":
    case "top":
      return [size(property, value)];
    case "width":
      return [size("w", value)];
    case "height":
      return [size("h", value)];
    case "box-sizing":
      return value === "border-box" ? ["box-border"] : ["box-content"];
    case "overflow":
      return [`overflow-${value}`];
    case "margin":
      return [size("m", value)];
    case "padding":
      return [size("p", value)];
    case "max-width":
      return value === "none" ? ["max-w-none"] : [`max-w-${arbitrary(value)}`];
    case "hyphens":
      return [`hyphens-${value}`];
    case "border-style":
      return [`border-${value}`];
    case "border-color":
      // One colour is a colour utility; one per side is the exact property.
      return value.includes(" ")
        ? [`[border-color:${value.replaceAll(" ", "_")}]`]
        : [`border-${arbitrary(value)}`];
    case "outline-offset":
      return [size("outline-offset", value)];
    case "font-style":
      return [value === "italic" ? "italic" : "not-italic"];
    case "text-decoration-line":
      return [value];
    case "text-transform":
      return [value];
    case "display":
      return [value];
    case "flex-direction":
      return [value === "column" ? "flex-col" : "flex-row"];
    case "justify-content":
      return [
        value === "center"
          ? "justify-center"
          : value === "flex-end"
            ? "justify-end"
            : "justify-start",
      ];
    case "mix-blend-mode":
      return [`mix-blend-${value}`];
    case "object-position":
      return [`object-${arbitrary(value)}`];
    case "background-color":
      return [`bg-${arbitrary(value)}`];
    case "background-image":
      return [`bg-${arbitrary(value)}`];
    case "border-radius":
      // "rounded-full" is a pill in Tailwind v4; an ellipse needs 50%.
      return [size("rounded", value)];
    case "border": {
      const [width, style, color] = value.split(" ") as [string, string, string];
      return [`border-${arbitrary(width)}`, `border-${style}`, `border-${arbitrary(color)}`];
    }
    case "opacity":
      return value === "0"
        ? ["opacity-0"]
        : value === "1"
          ? ["opacity-100"]
          : [`opacity-${arbitrary(value)}`];
    case "box-shadow":
      return [`shadow-${arbitrary(value)}`];
    case "text-shadow":
      return [`text-shadow-${arbitrary(value)}`];
    case "color":
      return [`text-${arbitrary(value)}`];
    case "font-size":
      return [`text-${arbitrary(value)}`];
    case "font-weight":
      return [WEIGHTS[value] ?? `font-${arbitrary(value)}`];
    case "line-height":
      return [`leading-${arbitrary(value)}`];
    case "letter-spacing":
      return [`tracking-${arbitrary(value)}`];
    case "text-align":
      return [`text-${value}`];
    case "white-space":
      return [`whitespace-${value}`];
    case "object-fit":
      return [`object-${value}`];
    default:
      // font-family, transform and anything else: an arbitrary property, exact as written.
      return [`[${property}:${value.replaceAll(", ", ",").replaceAll(" ", "_")}]`];
  }
}

/** Later declarations of a property replace earlier ones, as later CSS rules would. */
function merge(...lists: CssDeclaration[][]): CssDeclaration[] {
  const byProperty = new Map<string, string>();
  for (const list of lists) for (const [property, value] of list) byProperty.set(property, value);
  return [...byProperty];
}

const classes = (css: CssDeclaration[]) => css.flatMap(utility).join(" ");

/**
 * Class lists for the stage and each element. Motion exports fold each element's first keyframe
 * in, so nothing flashes before Motion's first frame.
 */
export function tailwindClasses(project: Project, startingStateToo: boolean) {
  const starts = startingStateToo ? startingState(project) : new Map<string, CssDeclaration[]>();
  const clickable = clickTargets(project);
  const pin = pinLength(project);
  const animated = animatedByElement(project);
  return {
    stage: classes(stageCss(project)),
    ...(pin !== null && { pin: classes(pinSectionCss(pin)) }),
    // Split text (schema v6): each text's pieces share its filters and its first keyframe.
    piece: (element: MotionElement) =>
      classes(
        merge(
          pieceCss(pieceFilters(project, element.id)),
          starts.get(pieceId(element.id, 0)) ?? [],
        ),
      ),
    word: classes(WORD_CSS),
    sr: "sr-only",
    element: (element: MotionElement) =>
      [
        classes(merge(staticCss(element, animated.get(element.id)), starts.get(element.id) ?? [])),
        ...(clickable.has(element.id) ? ["cursor-pointer"] : []),
      ].join(" "),
  };
}

/** The stylesheet a Tailwind export needs: Tailwind itself, and the page centring the stage. */
export const tailwindEntryCss = (project: Project) =>
  `@import "tailwindcss";

/* Centre the animation in the window. */
body {
${pageBodyCss(project)
  .map(([property, value]) => `  ${property}: ${value};`)
  .join("\n")}
}
`;
