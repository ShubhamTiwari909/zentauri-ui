import type { ReactNode } from "react";

export type StoryViewerItem = {
  id: string;
  label: string;
  /** Time to display this item before advancing. Defaults to 5000 ms. */
  durationMs?: number;
  /** Render content with access to the playback state, for example to pause media. */
  content: ReactNode | ((state: { paused: boolean }) => ReactNode);
};

export type StoryViewerProps = {
  items: readonly StoryViewerItem[];
  label?: string;
  /** Start the timed sequence on mount. Defaults to false. */
  autoPlay?: boolean;
  activeIndex?: number;
  defaultActiveIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  /** Called after the final item's timer completes. */
  onComplete?: () => void;
  className?: string;
};
