import type { ReleaseBeaconProps } from "../types";

export interface ReleaseBeaconAnimatedProps extends ReleaseBeaconProps {
  /** Play the entrance on mount, or render the completed state immediately. */
  animation?: "reveal" | "none";
}
