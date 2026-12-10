import type { ComponentPropsWithRef, ReactNode } from "react";

export type TimelineChapter = { time: number; label: string };
export type TimelineScrubberProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange"
> & {
  /** Duration and positions use seconds. */
  duration: number;
  value: number;
  onSeek: (time: number) => void;
  chapters?: readonly TimelineChapter[];
  label?: string;
  step?: number;
  formatTime?: (time: number) => string;
  renderPreview?: (time: number, chapter?: TimelineChapter) => ReactNode;
};
