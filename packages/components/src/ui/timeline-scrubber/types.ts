import type { VariantProps } from "class-variance-authority";
import type { timelineScrubberVariants } from "./variants";
import type { ComponentPropsWithRef, ReactNode } from "react";

export type TimelineChapter = { time: number; label: string };
export type TimelineScrubberProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange"
> &
  VariantProps<typeof timelineScrubberVariants> & {
    /** Duration and positions use seconds. */
    duration: number;
    /** Controlled playhead position. Update it immediately when starting an asynchronous seek. */
    value: number;
    onSeek: (time: number) => void;
    chapters?: readonly TimelineChapter[];
    label?: string;
    step?: number;
    formatTime?: (time: number) => string;
    renderPreview?: (time: number, chapter?: TimelineChapter) => ReactNode;
  };
