import { EFFECT_VARS, FILTER_VARS, TRANSFORM_ORDER, type ElementValues } from "@motion-studio/core";
import type { CSSProperties } from "react";

/**
 * CSS for an element's sampled values. x and y are offsets from the element's frame, and
 * transforms always compose in the schema's fixed order (ADR 0001).
 */
export function animatedStyle(values: ElementValues | undefined): CSSProperties {
  if (!values) return {};
  const parts: string[] = [];
  for (const property of TRANSFORM_ORDER) {
    const value = values[property];
    if (typeof value !== "number") continue;
    if (property === "x") parts.push(`translateX(${value}px)`);
    if (property === "y") parts.push(`translateY(${value}px)`);
    if (property === "rotate") parts.push(`rotate(${value}deg)`);
    if (property === "scale") parts.push(`scale(${value})`);
  }
  const style: CSSProperties = {};
  if (parts.length > 0) style.transform = parts.join(" ");
  if (typeof values.opacity === "number") style.opacity = values.opacity;
  if (typeof values.backgroundColor === "string") style.backgroundColor = values.backgroundColor;
  // A path's drawn share: its stroke-dashoffset follows this variable.
  if (typeof values.draw === "number")
    (style as Record<string, unknown>)["--ms-draw"] = values.draw;
  // Filters: the layer's filter reads these variables (schema v6).
  for (const [property, variable] of Object.entries({ ...EFFECT_VARS, ...FILTER_VARS })) {
    const value = values[property as keyof typeof FILTER_VARS];
    if (typeof value === "number") (style as Record<string, unknown>)[variable] = value;
  }
  return style;
}
