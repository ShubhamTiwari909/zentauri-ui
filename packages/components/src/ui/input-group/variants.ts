import { cva } from "class-variance-authority";
import {
  zuiInputGroupAppearances,
  zuiInputGroupBase,
} from "../../design-system/input-group";

export const inputGroupAppearances = Object.keys(
  zuiInputGroupAppearances,
) as readonly (keyof typeof zuiInputGroupAppearances)[];

export const inputGroupVariants = cva(zuiInputGroupBase, {
  variants: { appearance: zuiInputGroupAppearances },
  defaultVariants: { appearance: "default" },
});
