import { cva } from "class-variance-authority";
import {
  zuiBottomNavigationAppearances,
  zuiBottomNavigationBase,
} from "../../design-system/bottom-navigation";

export const bottomNavigationAppearances = Object.keys(
  zuiBottomNavigationAppearances,
) as readonly (keyof typeof zuiBottomNavigationAppearances)[];

export const bottomNavigationVariants = cva(zuiBottomNavigationBase, {
  variants: { appearance: zuiBottomNavigationAppearances },
  defaultVariants: { appearance: "default" },
});
