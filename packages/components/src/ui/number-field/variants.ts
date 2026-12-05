import { cva } from "class-variance-authority";

import {
  zuiNumberFieldAppearances,
  zuiNumberFieldControl,
} from "../../design-system/number-field";

export const numberFieldAppearances = Object.keys(
  zuiNumberFieldAppearances,
) as readonly (keyof typeof zuiNumberFieldAppearances)[];

export const numberFieldVariants = cva(zuiNumberFieldControl, {
  variants: { appearance: zuiNumberFieldAppearances },
  defaultVariants: { appearance: "default" },
});
