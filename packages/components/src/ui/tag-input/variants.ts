import { cva } from "class-variance-authority";

import {
  zuiTagInputAppearances,
  zuiTagInputControl,
} from "../../design-system/tag-input";

export const tagInputAppearances = Object.keys(
  zuiTagInputAppearances,
) as readonly (keyof typeof zuiTagInputAppearances)[];

export const tagInputVariants = cva(zuiTagInputControl, {
  variants: { appearance: zuiTagInputAppearances },
  defaultVariants: { appearance: "default" },
});
