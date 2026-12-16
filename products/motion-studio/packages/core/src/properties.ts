import { EFFECT_PROPERTIES } from "./effects";
/**
 * The closed list of animatable properties in schema v0 (ADR 0001).
 * Units are fixed per property in v0, so tracks carry no unit field.
 * Transforms always compose in TRANSFORM_ORDER, whatever order tracks appear in.
 */
export const PROPERTIES = {
  opacity: { kind: "number", unit: "none", min: 0, max: 1, default: 1 },
  x: { kind: "number", unit: "px", default: 0 },
  y: { kind: "number", unit: "px", default: 0 },
  scale: { kind: "number", unit: "none", min: 0, default: 1 },
  rotate: { kind: "number", unit: "deg", default: 0 },
  backgroundColor: { kind: "color", default: "#00000000" },
  /** How much of a path's stroke is drawn, 0 to 1 (schema v5). Paths only. */
  draw: { kind: "number", unit: "none", min: 0, max: 1, default: 1 },
  /**
   * A path's outline, as SVG path data (schema v5): keys morph number by number, so every key of
   * a track shares one template (the same commands and point count). Paths only.
   */
  shape: { kind: "path", default: "" },
  /**
   * Filters (schema v6), for any layer. Each animates its own CSS variable, which the layer's
   * filter reads (FILTER_VARS), so the four can play on independent keys.
   */
  blur: { kind: "number", unit: "px", min: 0, max: 200, default: 0 },
  brightness: { kind: "number", unit: "none", min: 0, max: 3, default: 1 },
  saturate: { kind: "number", unit: "none", min: 0, max: 3, default: 1 },
  grayscale: { kind: "number", unit: "none", min: 0, max: 1, default: 0 },
  /**
   * Progress along a path layer (schema v6), 0 at its start to 1 at its end; the track names the
   * path. It plays as X and Y (and Rotate when the layer turns with the path): see path-follow.
   */
  along: { kind: "number", unit: "none", min: 0, max: 1, default: 0 },
  ...EFFECT_PROPERTIES,
} as const satisfies Record<string, PropertySpec>;

export type PropertySpec =
  | {
      kind: "number";
      unit: "%" | "px" | "deg" | "none";
      min?: number;
      max?: number;
      default: number;
    }
  | { kind: "color"; default: string }
  | { kind: "path"; default: string };

export type AnimatableProperty = keyof typeof PROPERTIES;

export const ANIMATABLE_PROPERTIES = Object.keys(PROPERTIES) as [
  AnimatableProperty,
  ...AnimatableProperty[],
];

/** The animatable filters, and the CSS variable each one plays through. */
export const FILTER_VARS = {
  blur: "--ms-blur",
  brightness: "--ms-brightness",
  saturate: "--ms-saturate",
  grayscale: "--ms-grayscale",
} as const satisfies Partial<Record<AnimatableProperty, string>>;

export type FilterProperty = keyof typeof FILTER_VARS;

export const isFilterProperty = (property: string): property is FilterProperty =>
  property in FILTER_VARS;

/** translate → rotate → scale, fixed so every engine composes transforms identically. */
export const TRANSFORM_ORDER = [
  "x",
  "y",
  "rotate",
  "scale",
] as const satisfies readonly AnimatableProperty[];
