import { z } from "zod";
export { coverRadius, circleAt } from "./geometry";
const progress = { kind: "number", unit: "none", min: 0, max: 1, default: 0 } as const;
const percent = { kind: "number", unit: "%", min: 0, max: 100, default: 50 } as const;
const length = { kind: "number", unit: "px", min: 0, max: 100000, default: 0 } as const;
export const EFFECT_PROPERTIES = {
  maskRadius: length,
  maskX: percent,
  maskY: percent,
  wipe: { ...percent, default: 0 },
  borderRadius: length,
  strokeWidth: { ...length, max: 200, default: 4 },
  contrast: { ...progress, max: 3, default: 1 },
  polygonMix: progress,
  gradientMix: progress,
  shadowMix: progress,
} as const;
export type EffectProperty = keyof typeof EFFECT_PROPERTIES;
export const EFFECT_VARS = {
  maskRadius: "--ms-radius",
  maskX: "--ms-center-x",
  maskY: "--ms-center-y",
  wipe: "--ms-wipe",
  borderRadius: "--ms-corner",
  strokeWidth: "--ms-stroke-width",
  contrast: "--ms-contrast",
  polygonMix: "--ms-polygon",
  gradientMix: "--ms-gradient",
  shadowMix: "--ms-shadow",
} as const satisfies Record<EffectProperty, string>;
export const EFFECT_LABELS = {
  maskRadius: "Mask radius",
  maskX: "Mask center X",
  maskY: "Mask center Y",
  wipe: "Wipe",
  borderRadius: "Corner radius",
  contrast: "Contrast",
  strokeWidth: "Stroke width",
  polygonMix: "Polygon progress",
  gradientMix: "Gradient progress",
  shadowMix: "Shadow progress",
} satisfies Record<EffectProperty, string>;
export function effectDescriptor(property: EffectProperty) {
  return {
    property,
    ...EFFECT_PROPERTIES[property],
    label: EFFECT_LABELS[property],
    variable: EFFECT_VARS[property],
    interpolation: "clamped" as const,
    layout: false,
    owner: clipOwner(property) ? "clip-path" : property,
    cost: property === "contrast" ? "filter" : "paint",
    reducedPose: "load-end / interaction-rest",
  };
}
export const isEffect = (key: string): key is EffectProperty =>
  Object.hasOwn(EFFECT_PROPERTIES, key);
export function clampEffect(key: EffectProperty, value: number) {
  const { min, max } = EFFECT_PROPERTIES[key];
  return Math.max(min, Math.min(max, value));
}
const pct = z.number().min(0).max(100);
const point = z.tuple([pct, pct]);
const polygon = z.array(point).min(3).max(32);
const color = z.string().regex(/^#(?:[a-fA-F0-9]{3}|[a-fA-F0-9]{6}|[a-fA-F0-9]{8})$/);
const gradient = z.strictObject({
  angle: z.number().min(-3600).max(3600),
  stops: z
    .array(z.strictObject({ at: pct, color }))
    .min(2)
    .max(8)
    .refine((s) => s.every((v, i) => !i || v.at >= s[i - 1]!.at), "Order stops by percentage"),
});
const offset = z.number().min(-2000).max(2000);
const shadow = z.strictObject({
  x: offset,
  y: offset,
  blur: z.number().min(0).max(200),
  spread: offset,
  color,
});
export const EffectStyleSchema = z.strictObject({
  polygonMix: z
    .tuple([polygon, polygon])
    .refine(([a, b]) => a.length === b.length, "Match polygon point counts")
    .optional(),
  gradientMix: z
    .tuple([gradient, gradient])
    .refine(([a, b]) => a.stops.length === b.stops.length, "Match gradient stops")
    .optional(),
  shadowMix: z.tuple([shadow, shadow]).optional(),
  gradientText: z.boolean().optional(),
});
type Data = z.infer<typeof EffectStyleSchema>;
export function supportsEffect(kind: string, key: EffectProperty, data?: Data) {
  if (key === "strokeWidth") return kind === "path";
  if (key === "borderRadius") return ["rect", "image", "text"].includes(kind);
  if (key === "polygonMix") return !!data?.polygonMix;
  if (key === "gradientMix")
    return (
      !!data?.gradientMix &&
      ["rect", "text", "ellipse"].includes(kind) &&
      (!data.gradientText || kind === "text")
    );
  if (key === "shadowMix") return !!data?.shadowMix && ["rect", "image", "ellipse"].includes(kind);
  return true;
}
export const clipOwner = (key: string) =>
  ["maskRadius", "maskX", "maskY"].includes(key)
    ? "circle"
    : key === "wipe" || key === "polygonMix"
      ? key
      : null;
export function effectNumber(key: EffectProperty) {
  const { min, max, default: base } = EFFECT_PROPERTIES[key];
  return "clamp(" + min + ", var(" + EFFECT_VARS[key] + ", " + base + "), " + max + ")";
}
export function effectCss(active: ReadonlySet<string>, data?: Data) {
  const css: [string, string][] = [];
  const unit = (key: EffectProperty, u: string) => "calc(" + effectNumber(key) + " * 1" + u + ")";
  if (active.has("borderRadius")) css.push(["border-radius", unit("borderRadius", "px")]);
  if (active.has("maskRadius") || active.has("maskX") || active.has("maskY"))
    css.push([
      "clip-path",
      "circle(" +
        (active.has("maskRadius") ? unit("maskRadius", "px") : "closest-side") +
        " at " +
        (active.has("maskX") ? unit("maskX", "%") : "50%") +
        " " +
        (active.has("maskY") ? unit("maskY", "%") : "50%") +
        ")",
    ]);
  if (active.has("wipe"))
    css.push(["clip-path", "inset(0 calc(100% - " + unit("wipe", "%") + ") 0 0)"]);
  if (!data) return css;
  const mix = (key: EffectProperty, a: number, b: number, u: string) =>
    "calc(" + a + u + " + " + (b - a) + u + " * " + effectNumber(key) + ")";
  const blend = (key: EffectProperty, a: string, b: string) =>
    "color-mix(in srgb, " + a + ", " + b + " calc(" + effectNumber(key) + " * 100%))";
  if (active.has("polygonMix") && data.polygonMix) {
    const [a, b] = data.polygonMix;
    css.push([
      "clip-path",
      "polygon(" +
        a
          .map((p, i) => p.map((v, j) => mix("polygonMix", v, b[i]![j]!, "%")).join(" "))
          .join(", ") +
        ")",
    ]);
  }
  if (active.has("gradientMix") && data.gradientMix) {
    const [a, b] = data.gradientMix;
    const stops = a.stops.map(
      (s, i) =>
        blend("gradientMix", s.color, b.stops[i]!.color) +
        " " +
        mix("gradientMix", s.at, b.stops[i]!.at, "%"),
    );
    css.push([
      "background-image",
      "linear-gradient(" +
        mix("gradientMix", a.angle, b.angle, "deg") +
        ", " +
        stops.join(", ") +
        ")",
    ]);
    if (data.gradientText) css.push(["background-clip", "text"], ["color", "transparent"]);
  }
  if (active.has("shadowMix") && data.shadowMix) {
    const [a, b] = data.shadowMix;
    css.push([
      "box-shadow",
      (["x", "y", "blur", "spread"] as const)
        .map((k) => mix("shadowMix", a[k], b[k], "px"))
        .join(" ") +
        " " +
        blend("shadowMix", a.color, b.color),
    ]);
  }
  return css;
}
