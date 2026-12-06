import type { ReactNode } from "react";

export type StoryViewerItem = {
  id: string;
  label: string;
  /** Time to display this item before advancing. Missing, non-positive, or non-finite durations use 5000 ms. */
  durationMs?: number;
  /** Render content with access to the playback state, for example to pause media. */
  content: ReactNode | ((state: { paused: boolean }) => ReactNode);
};

export type StoryViewerProps = {
  items: readonly StoryViewerItem[];
  label?: string;
  /** Start the timed sequence on mount. Defaults to false. */
  autoPlay?: boolean;
  /** Controlled, zero-based item index. Finite values are truncated and clamped to the available range. */
  activeIndex?: number;
  /** Initial zero-based index for uncontrolled use. Defaults to 0 and uses the same bounds as activeIndex. */
  defaultActiveIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  /** Called after the final item's timer completes. */
  onComplete?: () => void;
  className?: string;
};
