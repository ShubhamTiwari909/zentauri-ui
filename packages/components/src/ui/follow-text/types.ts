import type { ComponentPropsWithoutRef } from "react";
import type {
  MotionSurfaceStyle,
  SurfacePoint,
} from "../../hooks/useMotionSurface";

export interface FollowTextProps extends Omit<
  ComponentPropsWithoutRef<"div">,
  "children"
> {
  /** Inline styles and component CSS variable overrides. */
  style?: MotionSurfaceStyle;
  /** Initial point in percentages from 0 to 100. Pass a new point to move the effect from an external control. */
  point?: SurfacePoint;

  /** Semantic element used for the text. @default "span" */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  /** The lettering to display. */
  children: string;
  /** Class applied to the element containing the letters. */
  textClassName?: string;
}
