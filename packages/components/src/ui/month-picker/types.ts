import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef } from "react";
import type { monthPickerVariants } from "./variants";

/** A Gregorian calendar month in YYYY-MM format. */
export type MonthValue = string;
export type MonthRange = { from: MonthValue; to?: MonthValue };

type MonthPickerCommon = Omit<
  ComponentPropsWithRef<"button">,
  "children" | "value" | "defaultValue" | "onChange"
> &
  VariantProps<typeof monthPickerVariants> & {
    /** Earliest selectable month in YYYY-MM format. */
    min?: MonthValue;
    /** Latest selectable month in YYYY-MM format. */
    max?: MonthValue;
    locale?: string;
    placeholder?: string;
    /** Accessible label for the popup. */
    calendarLabel?: string;
    /** Submit one input in single mode or name.from and name.to in range mode. */
    name?: string;
  };

export type MonthPickerProps = MonthPickerCommon &
  (
    | {
        mode?: "single";
        value?: MonthValue | null;
        defaultValue?: MonthValue | null;
        onValueChange?: (value: MonthValue) => void;
      }
    | {
        mode: "range";
        value?: MonthRange | null;
        defaultValue?: MonthRange | null;
        onValueChange?: (range: MonthRange) => void;
      }
  );
