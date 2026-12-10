import { cva } from "class-variance-authority";
import {
  zuiActivityHeatmapAppearances,
  zuiActivityHeatmapBase,
} from "../../design-system/activity-heatmap";

export const activityHeatmapVariants = cva(zuiActivityHeatmapBase, {
  variants: { appearance: zuiActivityHeatmapAppearances },
  defaultVariants: { appearance: "default" },
});

export type ActivityHeatmapAppearance =
  keyof typeof zuiActivityHeatmapAppearances;
export const activityHeatmapAppearances = Object.keys(
  zuiActivityHeatmapAppearances,
) as ActivityHeatmapAppearance[];
