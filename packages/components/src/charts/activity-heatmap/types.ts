import type { VariantProps } from "class-variance-authority";
import type { activityHeatmapVariants } from "./variants";
import type { ComponentPropsWithRef } from "react";

export type ActivityDay = {
  /** Calendar date in YYYY-MM-DD format, interpreted as UTC. */
  date: string;
  value: number;
};

export type ActivityHeatmapProps = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> &
  VariantProps<typeof activityHeatmapVariants> & {
    data: readonly ActivityDay[];
    /** Inclusive start date. Omit to start at the first data point. */
    startDate?: string;
    /** Inclusive end date. Omit to end at the last data point. */
    endDate?: string;
    selectedDate?: string;
    onDaySelect?: (day: ActivityDay) => void;
    /** Sunday is 0, Monday is 1. */
    weekStartsOn?: 0 | 1;
    locale?: string;
    label?: string;
    formatDay?: (day: ActivityDay) => string;
    /** Override the default English legend and empty-state strings. */
    labels?: {
      less?: string;
      more?: string;
      empty?: string;
      rangeTooLarge?: string;
      legend?: (formattedMaximum: string) => string;
    };
  };
