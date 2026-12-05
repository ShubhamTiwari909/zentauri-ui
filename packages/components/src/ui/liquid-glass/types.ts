import type { ReactNode, ComponentPropsWithoutRef } from "react";
import type { MotionSurfaceStyle } from "../../hooks/useMotionSurface";

export interface LiquidGlassProps extends ComponentPropsWithoutRef<"div"> {
  /** Inline styles and component CSS variable overrides. */
  style?: MotionSurfaceStyle;
  /** Controlled progress from 0 to 1. Takes precedence over observed scrolling. */
  progress?: number;
  /** Ref to a mounted vertical scroll container. */
  scrollRef?: { readonly current: HTMLElement | null };
  /** Reports the normalized scroll position of the container. */
  onProgressChange?: (progress: number) => void;

  /** Artwork or content behind the glass. */
  backdrop?: ReactNode;
  backdropClassName?: string;
  surfaceClassName?: string;
}
