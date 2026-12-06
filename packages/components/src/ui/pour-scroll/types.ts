import type { ReactNode, ComponentPropsWithoutRef } from "react";
import type { MotionSurfaceStyle } from "../../hooks/useMotionSurface";

export interface PourScrollProps extends Omit<
  ComponentPropsWithoutRef<"div">,
  "children"
> {
  /** Inline styles and component CSS variable overrides. */
  style?: MotionSurfaceStyle;
  /** Controlled progress from 0 to 1. Takes precedence over observed scrolling. */
  progress?: number;
  /** Ref to a mounted vertical scroll container. */
  scrollRef?: { readonly current: HTMLElement | null };
  /** Reports the normalized scroll position of the container. */
  onProgressChange?: (progress: number) => void;

  /** Content layered in front of the fill. A renderer receives normalized progress. */
  children?: ReactNode | ((progress: number) => ReactNode);
  /** Class applied to the vessel. */
  vesselClassName?: string;
}
