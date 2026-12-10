import { cva } from "class-variance-authority";
import {
  zuiTimelineScrubberBase,
  zuiTimelineScrubberPreview,
  zuiTimelineScrubberTrack,
} from "../../design-system/timeline-scrubber";

export const timelineScrubberVariants = cva(zuiTimelineScrubberBase);
export const timelineScrubberTrackVariants = cva(zuiTimelineScrubberTrack);
export const timelineScrubberPreviewVariants = cva(zuiTimelineScrubberPreview);
