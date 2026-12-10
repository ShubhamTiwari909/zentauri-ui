import { cva } from "class-variance-authority";
import {
  zuiTimelineScrubberAppearances,
  zuiTimelineScrubberBase,
  zuiTimelineScrubberPreview,
  zuiTimelineScrubberTrack,
} from "../../design-system/timeline-scrubber";

export const timelineScrubberVariants = cva(zuiTimelineScrubberBase, {
  variants: { appearance: zuiTimelineScrubberAppearances },
  defaultVariants: { appearance: "default" },
});

export type TimelineScrubberAppearance =
  keyof typeof zuiTimelineScrubberAppearances;
export const timelineScrubberAppearances = Object.keys(
  zuiTimelineScrubberAppearances,
) as TimelineScrubberAppearance[];
export const timelineScrubberTrackVariants = cva(zuiTimelineScrubberTrack);
export const timelineScrubberPreviewVariants = cva(zuiTimelineScrubberPreview);
