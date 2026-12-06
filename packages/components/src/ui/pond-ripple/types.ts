import type { ComponentPropsWithoutRef } from "react";
import type {
  MotionSurfaceStyle,
  SurfacePoint,
} from "../../hooks/useMotionSurface";

export interface PondRippleProps extends ComponentPropsWithoutRef<"div"> {
  /** Inline styles and component CSS variable overrides. */
  style?: MotionSurfaceStyle;
  /** A new object sends a ripple from this point, in percentages from 0 to 100. */
  origin?: SurfacePoint;
  /** Hide the built-in keyboard and touch control when providing an external control. */
  hideControl?: boolean;
  rippleLabel?: string;
}
