import type { ReactNode, ComponentPropsWithoutRef } from "react";
import type { MotionSurfaceStyle } from "../../hooks/useMotionSurface";

export interface GlassShatterProps extends ComponentPropsWithoutRef<"div"> {
  /** Inline styles and component CSS variable overrides. */
  style?: MotionSurfaceStyle;
  /** Controlled shatter state. */
  shattered?: boolean;
  /** Initial state when uncontrolled. @default false */
  defaultShattered?: boolean;
  /** Called when the built-in button requests a state change. */
  onShatteredChange?: (shattered: boolean) => void;
  /** Visual-only fragment renderer for content with IDs, controls, or side effects. Use unique IDs per fragment when needed. */
  renderFragment?: (index: number) => ReactNode;
  /** Class applied to the surface frame that sizes the artwork and its fragments. */
  surfaceClassName?: string;
  /** Hide the built-in button when providing an external control. */
  hideControl?: boolean;
  shatterLabel?: string;
  restoreLabel?: string;
}
