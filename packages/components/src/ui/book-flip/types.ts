import type { ReactNode, ComponentPropsWithoutRef } from "react";
import type { MotionSurfaceStyle } from "../../hooks/useMotionSurface";

export interface BookFlipProps extends Omit<
  ComponentPropsWithoutRef<"div">,
  "children"
> {
  /** Inline styles and component CSS variable overrides. */
  style?: MotionSurfaceStyle;
  /** Pages to navigate, in reading order. Only the current page is interactive. */
  pages: readonly ReactNode[];
  /** Controlled zero-based page index. */
  page?: number;
  /** Initial zero-based page index when uncontrolled. @default 0 */
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Optional fixed page on the left side of a spread. */
  leftPage?: ReactNode;
  /** Optional fixed page on the right side of a spread. */
  rightPage?: ReactNode;
  bookClassName?: string;
  pageClassName?: string;
  /** Hide built-in navigation when providing accessible external controls. */
  hideControls?: boolean;
  previousLabel?: string;
  nextLabel?: string;
  /** Localize the live page announcement. */
  formatPageStatus?: (current: number, total: number) => string;
}
