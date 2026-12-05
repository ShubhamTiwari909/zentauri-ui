import { cva } from "class-variance-authority";
import {
  zuiToggleGroupAppearances,
  zuiToggleGroupBase,
} from "../../design-system/toggle-group";

export const toggleGroupAppearances = Object.keys(
  zuiToggleGroupAppearances,
) as readonly (keyof typeof zuiToggleGroupAppearances)[];

export const toggleGroupVariants = cva(zuiToggleGroupBase, {
  variants: { appearance: zuiToggleGroupAppearances },
  defaultVariants: { appearance: "default" },
});
