import { cva } from "class-variance-authority";

import {
  zuiTimeFieldAppearances,
  zuiTimeFieldBase,
} from "../../design-system/time-field";

export const timeFieldAppearances = Object.keys(
  zuiTimeFieldAppearances,
) as readonly (keyof typeof zuiTimeFieldAppearances)[];

export const timeFieldVariants = cva(zuiTimeFieldBase, {
  variants: { appearance: zuiTimeFieldAppearances },
  defaultVariants: { appearance: "default" },
});
