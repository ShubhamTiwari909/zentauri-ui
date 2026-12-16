import { effectCss, effectNumber } from "./effects";
import { FILTER_VARS, type FilterProperty } from "./properties";
import { FONT_STACKS, RENDER_DEFAULTS } from "./render";
import type { MotionElement } from "./schema";

export type CssDeclaration = readonly [property: string, value: string];

const px = (value: number) => (value === 0 ? "0" : `${Number(value.toFixed(3))}px`);

function gradientCss(gradient: NonNullable<MotionElement["style"]["gradient"]>): string {
  const stops = [...gradient.stops]
    .sort((a, b) => a.at - b.at)
    .map((stop) => `${stop.color} ${Number((stop.at * 100).toFixed(2))}%`)
    .join(", ");
  return gradient.type === "linear"
    ? `linear-gradient(${gradient.angle}deg, ${stops})`
    : `radial-gradient(circle, ${stops})`;
}

type Style = MotionElement["style"];

/**
 * "blur(4px) brightness(1.2)": the set filters in schema order, or null when none are set. An
 * animated filter reads its CSS variable instead, falling back to the static value (or to no
 * change), so a track can play it while the others stay put: `brightness(var(--ms-brightness, 1))`.
 */
export function filterCss(
  filter: Style["filter"],
  animated: ReadonlySet<string> = new Set(),
): string | null {
  const f = filter ?? {};
  const animatedOr = (name: FilterProperty, fallback: number, fn: (value: string) => string) =>
    animated.has(name)
      ? fn(`var(${FILTER_VARS[name]}, ${f[name] ?? fallback})`)
      : f[name] !== undefined
        ? fn(String(f[name]))
        : null;
  const parts = [
    animated.has("blur")
      ? `blur(calc(var(${FILTER_VARS.blur}, ${f.blur ?? 0}) * 1px))`
      : f.blur !== undefined
        ? `blur(${px(f.blur)})`
        : null,
    animatedOr("brightness", 1, (v) => `brightness(${v})`),
    animated.has("contrast")
      ? "contrast(" + effectNumber("contrast") + ")"
      : f.contrast !== undefined
        ? `contrast(${f.contrast})`
        : null,
    animatedOr("saturate", 1, (v) => `saturate(${v})`),
    animatedOr("grayscale", 0, (v) => `grayscale(${v})`),
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(" ") : null;
}

/** A border with one width and colour stays one shorthand; per-side ones use the longhands. */
function borderCss(style: Style): CssDeclaration[] {
  const { borderWidth: width, borderColor: color, borderStyle } = style;
  const visible = Array.isArray(width) ? width.some((w) => w > 0) : Boolean(width);
  if (!visible) return [];
  const lineStyle = borderStyle ?? "solid";
  if (!Array.isArray(width) && !Array.isArray(color)) {
    return [["border", `${px(width!)} ${lineStyle} ${color ?? "#000000"}`]];
  }
  const widths = Array.isArray(width) ? width : [width!, width!, width!, width!];
  return [
    ["border-width", widths.map(px).join(" ")],
    ["border-style", lineStyle],
    ["border-color", Array.isArray(color) ? color.join(" ") : (color ?? "#000000")],
  ];
}

/**
 * An element's static look as CSS declarations: frame, fill, gradient, border, radius, shadow and
 * typography. Animated values (opacity, transforms, fill colour over time) and static rotation are
 * applied on top by whichever engine plays the project. The editor canvas and every exporter use
 * this one function, so the preview and the export can't disagree about how an element looks.
 */
export function staticCss(
  element: MotionElement,
  /** The properties some track animates on this element: animated filters read variables. */
  animated: ReadonlySet<string> = new Set(),
): CssDeclaration[] {
  const { frame, style } = element;
  const css: CssDeclaration[] = [
    ["position", "absolute"],
    ["left", px(frame.x)],
    ["top", px(frame.y)],
    ["width", px(frame.width)],
    ["height", px(frame.height)],
    ["box-sizing", "border-box"],
  ];
  if (element.type === "group") return [...css, ...effectsCss(style, animated)];
  // A path's look is its SVG stroke and fill (see pathAttributes); its box only fades.
  if (element.type === "path") {
    if (element.style.opacity !== undefined) css.push(["opacity", String(element.style.opacity)]);
    return [...css, ...effectsCss(style, animated)];
  }

  if (style.backgroundColor) css.push(["background-color", style.backgroundColor]);
  if (style.gradient) css.push(["background-image", gradientCss(style.gradient)]);

  if (element.type === "ellipse") css.push(["border-radius", "50%"]);
  else if (Array.isArray(style.borderRadius)) {
    css.push(["border-radius", style.borderRadius.map(px).join(" ")]);
  } else if (style.borderRadius !== undefined) css.push(["border-radius", px(style.borderRadius)]);

  css.push(...borderCss(style));
  if (style.outline) {
    css.push([
      "outline",
      `${px(style.outline.width)} ${style.outline.style} ${style.outline.color}`,
    ]);
    if (style.outline.offset) css.push(["outline-offset", px(style.outline.offset)]);
  }
  if (style.opacity !== undefined) css.push(["opacity", String(style.opacity)]);

  if (style.shadows && style.shadows.length > 0) {
    // Text casts its shadow from the glyphs; shapes and images from their box.
    const shadows =
      element.type === "text"
        ? style.shadows.map((s) => `${px(s.x)} ${px(s.y)} ${px(s.blur)} ${s.color}`)
        : style.shadows.map(
            (s) =>
              `${s.inset ? "inset " : ""}${px(s.x)} ${px(s.y)} ${px(s.blur)} ${px(s.spread)} ${s.color}`,
          );
    css.push([element.type === "text" ? "text-shadow" : "box-shadow", shadows.join(", ")]);
  }

  if (element.type === "text") {
    // Text sets every property a page commonly styles on its paragraphs, defaults included, so
    // an exported animation reads the same in whatever page it is placed in (ADR 0014).
    css.push(["margin", "0"]);
    css.push(["max-width", "none"]);
    if (style.color) css.push(["color", style.color]);
    css.push([
      "font-family",
      style.fontFamily ? FONT_STACKS[style.fontFamily].css : RENDER_DEFAULTS.fontFamily,
    ]);
    if (style.fontSize) css.push(["font-size", px(style.fontSize)]);
    if (style.fontWeight) css.push(["font-weight", String(style.fontWeight)]);
    css.push(["line-height", String(style.lineHeight ?? RENDER_DEFAULTS.lineHeight)]);
    css.push(["letter-spacing", style.letterSpacing ? `${style.letterSpacing}em` : "normal"]);
    css.push(["text-align", style.textAlign ?? "start"]);
    css.push(["white-space", RENDER_DEFAULTS.whiteSpace]);
    css.push(["text-wrap-style", "auto"]);
    css.push(["hyphens", "manual"]);
    // Schema v6 text styling. Vertical alignment lays the text out as one column in its box.
    if (style.fontStyle === "italic") css.push(["font-style", "italic"]);
    if (style.textDecoration) css.push(["text-decoration-line", style.textDecoration]);
    if (style.textTransform) css.push(["text-transform", style.textTransform]);
    if (style.padding) css.push(["padding", px(style.padding)]);
    if (style.verticalAlign === "middle" || style.verticalAlign === "bottom") {
      css.push(["display", "flex"]);
      css.push(["flex-direction", "column"]);
      css.push(["justify-content", style.verticalAlign === "middle" ? "center" : "flex-end"]);
    }
  }
  if (element.type === "image") {
    css.push(["object-fit", style.objectFit ?? "cover"]);
    if (style.objectPosition) {
      const [x, y] = style.objectPosition;
      css.push([
        "object-position",
        `${Number((x * 100).toFixed(2))}% ${Number((y * 100).toFixed(2))}%`,
      ]);
    }
  }
  return [...css, ...effectsCss(style, animated)];
}

/** Filters, backdrop blur and blend mode (schema v6), for every kind of layer. */
function effectsCss(style: Style, animated: ReadonlySet<string>): CssDeclaration[] {
  const css: CssDeclaration[] = effectCss(animated, style.effects);
  const filter = filterCss(style.filter, animated);
  if (filter) css.push(["filter", filter]);
  if (style.backdropBlur) css.push(["backdrop-filter", `blur(${px(style.backdropBlur)})`]);
  if (style.blendMode) css.push(["mix-blend-mode", style.blendMode]);
  return css;
}

/** "background-color" → "backgroundColor", for React style objects. */
export const camelCss = (property: string) =>
  property.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

/**
 * A path's SVG presentation: stroke, width, cap and fill, as attributes for its <path>. The
 * stroke keeps its width however the frame stretches the path. `pathLength` 1 and a dash of 1 let
 * the `draw` property reveal it through `--ms-draw`.
 */
export function pathAttributes(
  element: Extract<MotionElement, { type: "path" }>,
  animatedWidth = false,
): [string, string][] {
  const { style } = element;
  return [
    ["d", element.d],
    ["fill", style.fill ?? "none"],
    ["stroke", style.stroke ?? "#16130f"],
    ["stroke-width", animatedWidth ? effectNumber("strokeWidth") : String(style.strokeWidth ?? 4)],
    ["stroke-linecap", style.strokeLinecap ?? "round"],
    ["stroke-linejoin", "round"],
    ["vector-effect", "non-scaling-stroke"],
    ["pathLength", "1"],
    ["stroke-dasharray", "1"],
  ];
}

/** The path's revealed length follows the element's --ms-draw (1 when nothing animates it). */
export const PATH_DASH_OFFSET = "calc(1 - var(--ms-draw, 1))";
