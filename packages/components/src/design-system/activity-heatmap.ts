import { zuiAccentAppearances } from "./accent-appearances";

export const zuiActivityHeatmapBase = "space-y-3";

export const zuiActivityHeatmapLevels = [
  "bg-[var(--zui-activity-heatmap-0,#e4e4e7)] dark:bg-[var(--zui-activity-heatmap-0-dark,#3f3f46)]",
  "bg-[var(--zui-activity-heatmap-1,#bae6fd)] dark:bg-[var(--zui-activity-heatmap-1-dark,#0c4a6e)]",
  "bg-[var(--zui-activity-heatmap-2,#38bdf8)] dark:bg-[var(--zui-activity-heatmap-2-dark,#0369a1)]",
  "bg-[var(--zui-activity-heatmap-3,#0284c7)] dark:bg-[var(--zui-activity-heatmap-3-dark,#0ea5e9)]",
  "bg-[var(--zui-activity-heatmap-4,#075985)] dark:bg-[var(--zui-activity-heatmap-4-dark,#7dd3fc)]",
] as const;

export const zuiActivityHeatmapTintedLevels = [
  zuiActivityHeatmapLevels[0],
  "bg-[var(--zui-activity-heatmap-1,color-mix(in_oklab,var(--_zui-appearance-accent)_22%,#fff))] dark:bg-[var(--zui-activity-heatmap-1-dark,color-mix(in_oklab,var(--_zui-appearance-accent)_27%,#18181b))]",
  "bg-[var(--zui-activity-heatmap-2,color-mix(in_oklab,var(--_zui-appearance-accent)_43%,#fff))] dark:bg-[var(--zui-activity-heatmap-2-dark,color-mix(in_oklab,var(--_zui-appearance-accent)_51%,#18181b))]",
  "bg-[var(--zui-activity-heatmap-3,color-mix(in_oklab,var(--_zui-appearance-accent)_68%,#fff))] dark:bg-[var(--zui-activity-heatmap-3-dark,color-mix(in_oklab,var(--_zui-appearance-accent)_75%,#18181b))]",
  "bg-[var(--zui-activity-heatmap-4,var(--_zui-appearance-accent))] dark:bg-[var(--zui-activity-heatmap-4-dark,var(--_zui-appearance-accent))]",
] as const;

export const zuiActivityHeatmapAppearances = {
  default: "[--_zui-appearance-accent:initial]",
  ...zuiAccentAppearances,
} as const;
