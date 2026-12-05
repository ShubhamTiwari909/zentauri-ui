import type { ReactNode, ComponentPropsWithoutRef } from "react";
import type { MotionSurfaceStyle } from "../../hooks/useMotionSurface";

export interface SunsetScrollProps extends Omit<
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

  /** Foreground content, optionally rendered from normalized progress. */
  children?: ReactNode | ((progress: number) => ReactNode);
  /** Additional daytime artwork layered behind the foreground. */
  day?: ReactNode;
  /** Additional nighttime artwork layered behind the foreground. */
  night?: ReactNode;
}
