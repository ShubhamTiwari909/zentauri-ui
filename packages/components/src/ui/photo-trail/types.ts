import type { ComponentPropsWithoutRef } from "react";
import type {
  MotionSurfaceStyle,
  SurfacePoint,
} from "../../hooks/useMotionSurface";

export interface PhotoTrailProps extends ComponentPropsWithoutRef<"div"> {
  /** Inline styles and component CSS variable overrides. */
  style?: MotionSurfaceStyle;
  /** Decorative images cycled through in order. Provide equivalent text separately for meaningful images. */
  images: readonly string[];
  /** New points stamp a short trail, for example from a separate button. Coordinates are percentages. */
  points?: readonly SurfacePoint[];
  /** Minimum distance between pointer stamps, in surface percentage points. @default 10 */
  spacing?: number;
  /** Number of simultaneous photos, from 1 to 12. @default 6 */
  maxPhotos?: number;
  /** Hide the built-in keyboard and touch control when providing an external control. */
  hideControl?: boolean;
  trailLabel?: string;
}
