import { cva } from "class-variance-authority";
import {
  zuiMenubarAppearances,
  zuiMenubarBase,
} from "../../design-system/menubar";

export const menubarAppearances = Object.keys(
  zuiMenubarAppearances,
) as readonly (keyof typeof zuiMenubarAppearances)[];

export const menubarVariants = cva(zuiMenubarBase, {
  variants: { appearance: zuiMenubarAppearances },
  defaultVariants: { appearance: "default" },
});
