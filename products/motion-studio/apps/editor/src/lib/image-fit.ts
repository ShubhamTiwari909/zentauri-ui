import type { MotionElement } from "@motion-studio/core";

/**
 * On the canvas an image layer is a box around an <img>; exports style the <img> itself. The
 * fit and focal point (schema v6) go on the picture, as they do in an export.
 */
export function imageFit(element: MotionElement): React.CSSProperties {
  const [x, y] = element.style.objectPosition ?? [0.5, 0.5];
  return {
    objectFit: element.style.objectFit ?? "cover",
    objectPosition: `${x * 100}% ${y * 100}%`,
  };
}
