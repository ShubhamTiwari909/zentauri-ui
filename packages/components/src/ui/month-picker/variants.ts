import { cva } from "class-variance-authority";
import {
  zuiMonthPickerAppearances,
  zuiMonthPickerBase,
} from "../../design-system/month-picker";

export const monthPickerAppearances = Object.keys(
  zuiMonthPickerAppearances,
) as readonly (keyof typeof zuiMonthPickerAppearances)[];

export const monthPickerVariants = cva(zuiMonthPickerBase, {
  variants: { appearance: zuiMonthPickerAppearances },
  defaultVariants: { appearance: "default" },
});
