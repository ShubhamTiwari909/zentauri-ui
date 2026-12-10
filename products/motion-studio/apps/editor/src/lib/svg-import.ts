/**
 * Read an SVG file into path layers (schema v5). Every drawable shape becomes one path: paths as
 * they are; lines, polylines, polygons, rects, circles and ellipses converted to path data. Each
 * keeps its stroke, width, cap and fill. Everything shares the file's viewBox, so the shapes keep
 * their places when they're stretched together into one frame.
 */

import { SaxesParser } from "saxes";

export type ImportedShape = {
  name: string;
  d: string;
  stroke?: string;
  strokeWidth?: number;
  strokeLinecap?: "butt" | "round" | "square";
  fill?: string;
};

export type ImportedSvg = {
  viewBox: [number, number, number, number];
  shapes: ImportedShape[];
  /** Shapes inside a transform, which are imported without it. */
  transformed: number;
};

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const SHAPES = ["path", "line", "polyline", "polygon", "rect", "circle", "ellipse"];
// These containers are used by the selector below to exclude definitions and non-drawing content.
const SKIPPED = ["defs", "clipPath", "mask", "symbol", "pattern", "marker", "foreignObject"];
const ELEMENTS = new Set(["svg", "title", ...SHAPES, ...SKIPPED]);
const ATTRIBUTES = [
  "id",
  "viewBox",
  "width",
  "height",
  "transform",
  "style",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "fill",
  "d",
  "points",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
];

const num = (element: Element, name: string, fallback = 0) => {
  const value = Number.parseFloat(element.getAttribute(name) ?? "");
  return Number.isFinite(value) ? value : fallback;
};

/** An attribute or inline style, looked up through the shape's ancestors (SVG inherits these). */
function inherited(element: Element, name: string): string | null {
  // Up to and including the root <svg>, where icon sets often put their stroke.
  for (let at: Element | null = element; at; at = at.parentElement) {
    const inline = (at as SVGElement).style?.getPropertyValue(name);
    if (inline) return inline.trim();
    const attribute = at.getAttribute(name);
    if (attribute) return attribute.trim();
    if (at.localName === "svg") break;
  }
  return null;
}

/** Any CSS colour as #rrggbb or #rrggbbaa (the schema's colours), or undefined for none. */
function toHex(color: string | null): string | undefined {
  if (!color || color === "none" || color === "transparent") return undefined;
  const hex = color.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(hex)) return `#${[...hex.slice(1)].map((d) => d + d).join("")}`;
  if (/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/.test(hex)) return hex;
  // Named colours, hsl() and the rest: let the browser read them.
  let normalised = /^rgba?\(/.test(hex) ? hex : "";
  if (!normalised) {
    const context = document.createElement("canvas").getContext("2d");
    if (!context) return undefined;
    context.fillStyle = "#000000";
    context.fillStyle = color;
    normalised = context.fillStyle;
  }
  if (normalised.startsWith("#")) return normalised.toLowerCase();
  const [r = 0, g = 0, b = 0, a = 1] = normalised.match(/[\d.]+/g)?.map(Number) ?? [];
  const pair = (value: number) => Math.round(value).toString(16).padStart(2, "0");
  return `#${pair(r)}${pair(g)}${pair(b)}${a < 1 ? pair(a * 255) : ""}`;
}

const pointsPath = (points: string, close: boolean) => {
  const values = points
    .trim()
    .split(/[\s,]+/)
    .map(Number)
    .filter(Number.isFinite);
  const pairs: string[] = [];
  for (let i = 0; i + 1 < values.length; i += 2) pairs.push(`${values[i]} ${values[i + 1]}`);
  if (pairs.length === 0) return "";
  return `M ${pairs[0]}${pairs
    .slice(1)
    .map((pair) => ` L ${pair}`)
    .join("")}${close ? " Z" : ""}`;
};

/** A shape's outline as path data, or "" when it has nothing to draw. */
function pathData(element: Element): string {
  switch (element.localName) {
    case "path":
      return element.getAttribute("d")?.trim() ?? "";
    case "line":
      return `M ${num(element, "x1")} ${num(element, "y1")} L ${num(element, "x2")} ${num(element, "y2")}`;
    case "polyline":
      return pointsPath(element.getAttribute("points") ?? "", false);
    case "polygon":
      return pointsPath(element.getAttribute("points") ?? "", true);
    case "rect": {
      const [x, y, w, h] = [
        num(element, "x"),
        num(element, "y"),
        num(element, "width"),
        num(element, "height"),
      ];
      return w > 0 && h > 0 ? `M ${x} ${y} H ${x + w} V ${y + h} H ${x} Z` : "";
    }
    case "circle":
    case "ellipse": {
      const cx = num(element, "cx");
      const cy = num(element, "cy");
      const rx = element.localName === "circle" ? num(element, "r") : num(element, "rx");
      const ry = element.localName === "circle" ? rx : num(element, "ry");
      if (rx <= 0 || ry <= 0) return "";
      return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
    }
    default:
      return "";
  }
}

/** Build a detached SVG from the geometry and presentation data the importer reads. */
function parseSvg(text: string): Element {
  const parser = new SaxesParser({ xmlns: true });
  const stack: (Element | null)[] = [];
  let root: Element | undefined;

  parser.on("opentag", ({ local, uri, attributes }) => {
    const parent = stack.at(-1);
    if (
      (uri !== "" && uri !== SVG_NAMESPACE) ||
      local === "script" ||
      local === "style" ||
      (stack.length === 0 ? local !== "svg" : !parent)
    ) {
      stack.push(null);
      return;
    }

    const element = document.createElementNS(SVG_NAMESPACE, ELEMENTS.has(local) ? local : "g");
    for (const name of ATTRIBUTES) {
      const attribute = attributes[name];
      if (attribute) element.setAttribute(name, attribute.value);
    }
    if (parent) parent.append(element);
    else root = element;
    stack.push(element);
  });
  parser.on("closetag", () => stack.pop());
  const appendTitleText = (value: string) => {
    const element = stack.at(-1);
    if (element?.closest("title")) element.append(value);
  };
  parser.on("text", appendTitleText);
  parser.on("cdata", appendTitleText);

  try {
    parser.write(text).close();
  } catch {
    throw new Error("isn't an SVG file");
  }
  if (!root) throw new Error("isn't an SVG file");
  return root;
}

/** Parse SVG text. Throws with a reason people can read when it isn't usable. */
export function readSvg(text: string): ImportedSvg {
  const svg = parseSvg(text);
  const box = (svg.getAttribute("viewBox") ?? "")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const viewBox: [number, number, number, number] =
    box.length === 4 && box.every(Number.isFinite) && box[2]! > 0 && box[3]! > 0
      ? [box[0]!, box[1]!, box[2]!, box[3]!]
      : [0, 0, num(svg, "width", 100) || 100, num(svg, "height", 100) || 100];

  let transformed = 0;
  const shapes: ImportedShape[] = [];
  svg.querySelectorAll(SHAPES.join(", ")).forEach((element, index) => {
    // Definitions (gradients, clip paths, symbols) aren't drawn on their own.
    if (element.closest(SKIPPED.join(", "))) return;
    const d = pathData(element);
    if (!d) return;
    if (element.closest("[transform]")) transformed++;
    const stroke = toHex(inherited(element, "stroke"));
    // As SVG draws it: no fill attribute means black, no stroke means none, a stroke is 1 wide.
    const fillValue = inherited(element, "fill");
    const fill = fillValue === null ? "#000000" : toHex(fillValue);
    const given = Number.parseFloat(inherited(element, "stroke-width") ?? "");
    const width = stroke ? (Number.isFinite(given) ? given : 1) : 0;
    const cap = inherited(element, "stroke-linecap");
    const title = element.getAttribute("id") ?? element.querySelector("title")?.textContent;
    shapes.push({
      name:
        title?.trim() ||
        `${element.localName[0]!.toUpperCase()}${element.localName.slice(1)} ${index + 1}`,
      d,
      ...(stroke && { stroke }),
      strokeWidth: Math.min(200, Math.max(0, width)),
      ...((cap === "butt" || cap === "round" || cap === "square") && { strokeLinecap: cap }),
      ...(fill && { fill }),
    });
  });
  if (shapes.length === 0) throw new Error("has no shapes to draw");
  return { viewBox, shapes, transformed };
}
