import {
  childrenOf,
  pieceId,
  splitText,
  textSplit,
  PATH_DASH_OFFSET,
  pathAttributes,
  type MotionElement,
  type Project,
} from "@motion-studio/core";
import {
  elementClass,
  pieceClass,
  pinClass,
  pinLength,
  srClass,
  stageClass,
  wordClass,
} from "./css";
import { escapeHtml, htmlText, jsxText, slug } from "./naming";
import { clickTargets } from "./interactions";

/**
 * HTML for Vanilla, JSX for React, and template markup for Astro, Vue and Svelte.
 */
export type Flavour = "html" | "astro" | "jsx" | "vue" | "svelte";

const braces = (text: string) => text.replaceAll("{", "&#123;").replaceAll("}", "&#125;");
export const astroText = (text: string) => braces(htmlText(text));
/** An attribute value, escaped for the flavour (HTML-like flavours only). */
const attribute = (flavour: Flavour, value: string) =>
  flavour === "html" ? escapeHtml(value) : braces(escapeHtml(value));

/** JSX attribute quotes are HTML-like; JS escapes only work inside an expression. */
const jsxAttribute = (value: string) => {
  const literal = JSON.stringify(value);
  return /["&<>{}\\\r\n\t]/.test(value) ? `{${literal}}` : literal;
};

/**
 * Text content in a flavour. Vue and Svelte collapse runs of whitespace in template text, even
 * written as entities, so text whose spacing or characters matter is a string expression there,
 * as in JSX: `{{ "…" }}` in Vue, `{"…"}` in Svelte. Text layers keep every space as typed.
 */
function text(flavour: Flavour, value: string): string {
  if (flavour === "jsx") return jsxText(value);
  if (flavour === "html") return htmlText(value);
  if (flavour === "astro") return astroText(value);
  if (!/[{}<>&\n\t]| {2}|^\s|\s$/.test(value)) return htmlText(value);
  const literal = JSON.stringify(value);
  // In Vue, "}}" would end the interpolation and "<" could read as a tag: escape both in the string.
  return flavour === "vue"
    ? `{{ ${literal.replaceAll("}", "\\u007d").replaceAll("<", "\\u003c")} }}`
    : `{${literal}}`;
}

/** The class lists the markup carries: one class per element, or Tailwind utilities. */
export type Classes = {
  stage: string;
  element: (element: MotionElement) => string;
  /** The pinned stage's section (schema v5), when the project pins. */
  pin?: string;
  /** A split text's pieces, the word boxes around letters, and the text kept for screen readers. */
  piece: (element: MotionElement) => string;
  word: string;
  sr: string;
  /**
   * Renders a class attribute, for classes bound from a CSS module (`className={styles[…]}` in
   * React, `:class="$style[…]"` in Vue). Without it, classes are written as they are.
   */
  attribute?: (names: string) => string;
};

/** A class attribute in the flavour's syntax, or as the classes bind it. */
const classAttribute = (flavour: Flavour, classes: Classes, names: string) =>
  classes.attribute
    ? classes.attribute(names)
    : `${flavour === "jsx" ? "className" : "class"}="${names}"`;

/** Plain CSS: one class per element, named after the project (ADR 0014). */
export const cssClasses = (project: Project): Classes => ({
  stage: stageClass(project),
  element: (element) => elementClass(project, element.id),
  ...(pinLength(project) !== null && { pin: pinClass(project) }),
  piece: () => pieceClass(project),
  word: wordClass(project),
  sr: srClass(project),
});

/**
 * Markup for one element. Text is a paragraph, images keep their alt text, and shapes are hidden
 * from assistive technology because they carry no content. A group is a plain container around
 * its children, in stacking order. data-ms-id is what animations target.
 */
function element(
  project: Project,
  el: MotionElement,
  flavour: Flavour,
  classes: Classes,
  indent: string,
): string[] {
  const html = flavour !== "jsx";
  const cls = (names: string) => classAttribute(flavour, classes, names);
  // A click target is a button: focusable, announced, and pressed with Enter or Space too.
  const button = clickTargets(project).has(el.id);
  const label = html ? `"${attribute(flavour, el.name)}"` : jsxAttribute(el.name);
  if (el.behavior && (el.type === "rect" || el.type === "text")) {
    const { x, y, width, height } = el.frame;
    const tilt = project.depth?.layers.find((l) => l.id === el.id)?.tiltDeg;
    const title = el.type === "text" ? el.content : el.name;
    const aria = html ? '"' + attribute(flavour, title) + '"' : jsxAttribute(title);
    const box = html
      ? `style="position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;background:transparent;padding:0;border:0;text-align:left;cursor:pointer"`
      : `style={{position:"absolute",left:${x},top:${y},width:${width},height:${height},background:"transparent",padding:0,border:0,textAlign:"left",cursor:"pointer"}}`;
    const inner = html
      ? 'style="left:0;top:0;pointer-events:none"'
      : 'style={{left:0,top:0,pointerEvents:"none"}}';
    return [
      `${indent}<button type="button" aria-label=${aria} data-ms-id="${el.id}"${tilt ? ' data-ms-tilt="' + tilt + '"' : ""} ${box}><span data-ms-visual="" ${cls(classes.element(el))} ${inner}>${el.type === "text" ? text(flavour, el.content) : ""}</span></button>`,
    ];
  }
  const role = button
    ? ` role="button" ${html ? `tabindex="0"` : `tabIndex={0}`}${el.type === "text" ? "" : ` aria-label=${label}`}`
    : "";
  const attrs = `${cls(classes.element(el))} data-ms-id="${el.id}"${role}`;
  // Shapes carry no content, so they're hidden from assistive technology unless they're buttons.
  const hidden = button ? "" : ` aria-hidden="true"`;
  switch (el.type) {
    case "text": {
      const write = (value: string) => text(flavour, value);
      const by = textSplit(project, el.id);
      if (!by) return [`${indent}<p ${attrs}>${write(el.content)}</p>`];
      // Split text: screen readers read the whole text once; each letter or word is a box the
      // animation moves. Whitespace stays as it was, so the text wraps and breaks as written.
      const piece = (p: { text: string; index: number }) =>
        `<span ${cls(classes.piece(el))} data-ms-id="${pieceId(el.id, p.index)}" data-ms-piece>${write(p.text)}</span>`;
      const runs = splitText(el.content, by)
        .map((run) =>
          run.kind === "space"
            ? write(run.text)
            : by === "letter"
              ? `<span ${cls(classes.word)}>${run.pieces.map(piece).join("")}</span>`
              : piece(run.pieces[0]!),
        )
        .join("");
      return [
        `${indent}<p ${attrs}><span ${cls(classes.sr)}>${write(el.content)}</span><span aria-hidden="true">${runs}</span></p>`,
      ];
    }
    case "image":
      return [
        html
          ? `${indent}<img ${attrs} src="${attribute(flavour, el.src)}" alt="${attribute(flavour, el.alt)}" />`
          : `${indent}<img ${attrs} src=${jsxAttribute(el.src)} alt=${jsxAttribute(el.alt)} />`,
      ];
    case "path": {
      // An inline SVG stretched to the frame; its stroke keeps its width (vector-effect).
      // A morphing path starts at its first key, so engines that can't set d before their first
      // frame (Motion) don't flash the original outline.
      const rest = restShape(project, el.id);
      const attributes = pathAttributes(
        rest ? { ...el, d: rest } : el,
        project.timelines.some((t) =>
          t.tracks.some((k) => k.target === el.id && k.property === "strokeWidth"),
        ),
      ).map(([name, value]) =>
        html
          ? `${name}="${attribute(flavour, value)}"`
          : `${name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())}=${jsxAttribute(value)}`,
      );
      const dash = html
        ? `style="stroke-dashoffset: ${PATH_DASH_OFFSET}"`
        : `style={{ strokeDashoffset: ${JSON.stringify(PATH_DASH_OFFSET)} }}`;
      const svg = `<svg viewBox="${el.viewBox.join(" ")}" width="100%" height="100%" preserveAspectRatio="none" overflow="visible">`;
      return [
        `${indent}<div ${attrs}${hidden}>`,
        `${indent}  ${svg}`,
        `${indent}    <path ${attributes.join(" ")} ${dash} />`,
        `${indent}  </svg>`,
        `${indent}</div>`,
      ];
    }
    case "group":
      return [
        `${indent}<div ${attrs}>`,
        ...childrenOf(project, el.id).flatMap((child) =>
          element(project, child, flavour, classes, `${indent}  `),
        ),
        `${indent}</div>`,
      ];
    default:
      return [
        html ? `${indent}<div ${attrs}${hidden}></div>` : `${indent}<div ${attrs}${hidden} />`,
      ];
  }
}

/**
 * The stage and everything on it. `tag` is the stage element, `extra` any attributes the
 * framework adds (a React ref). data-ms-stage lets a page hold several animations.
 */
export function stageMarkup(
  project: Project,
  flavour: Flavour,
  classes: Classes,
  { tag, extra = "" }: { tag: string; extra?: string },
): string[] {
  const label =
    flavour === "jsx"
      ? jsxAttribute(project.project.name)
      : `"${attribute(flavour, project.project.name)}"`;
  const stage = [
    `<${tag}${extra} ${classAttribute(flavour, classes, classes.stage)} data-ms-stage="${slug(project.project.name)}" aria-label=${label}>`,
    ...(project.depth
      ? ['  <div data-ms-world style="position:absolute;inset:0;transform-style:preserve-3d">']
      : []),
    ...childrenOf(project, undefined).flatMap((el) => element(project, el, flavour, classes, "  ")),
    ...(project.depth ? ["  </div>"] : []),
    `</${tag}>`,
  ];
  // A pinned stage sticks inside a section as tall as the pin; the pinned timeline plays across it.
  return classes.pin
    ? [
        `<div ${classAttribute(flavour, classes, classes.pin)} data-ms-pin="${slug(project.project.name)}">`,
        ...stage.map((line) => `  ${line}`),
        `</div>`,
      ]
    : stage;
}

/** A morphing path's first key: its outline before any shape track plays. */
function restShape(project: Project, id: string): string | undefined {
  const track = project.timelines
    .flatMap((timeline) => timeline.tracks)
    .find((candidate) => candidate.target === id && candidate.property === "shape");
  const first = track?.keyframes[0]?.v;
  return typeof first === "string" ? first : undefined;
}
