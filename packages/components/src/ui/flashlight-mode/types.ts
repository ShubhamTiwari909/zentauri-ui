import type { ComponentPropsWithoutRef } from "react";
import type {
  MotionSurfaceStyle,
  SurfacePoint,
} from "../../hooks/useMotionSurface";

export interface FlashlightModeProps extends ComponentPropsWithoutRef<"div"> {
  /** Inline styles and component CSS variable overrides. */
  style?: MotionSurfaceStyle;
  /** Initial point in percentages from 0 to 100. Pass a new point to move the effect from an external control. */
  point?: SurfacePoint;

  /** Class applied to the full reveal scene. */
  sceneClassName?: string;
}
