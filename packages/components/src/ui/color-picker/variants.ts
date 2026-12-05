import { cva } from "class-variance-authority";

import {
  zuiColorPickerAppearances,
  zuiColorPickerBase,
} from "../../design-system/color-picker";

export const colorPickerAppearances = Object.keys(
  zuiColorPickerAppearances,
) as readonly (keyof typeof zuiColorPickerAppearances)[];

export const colorPickerVariants = cva(zuiColorPickerBase, {
  variants: { appearance: zuiColorPickerAppearances },
  defaultVariants: { appearance: "default" },
});
