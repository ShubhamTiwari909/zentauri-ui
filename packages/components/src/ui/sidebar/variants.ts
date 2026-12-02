import { cva } from "class-variance-authority";

import {
  zuiSidebarAppearances,
  zuiSidebarInteractive,
  zuiSidebarPaletteInteraction,
  zuiSidebarLink,
  zuiSidebarLinkActive,
} from "../../design-system/sidebar";

export const sidebarAppearances = Object.keys(
  zuiSidebarAppearances,
) as (keyof typeof zuiSidebarAppearances)[];

export const sidebarVariants = cva("", {
  variants: { appearance: zuiSidebarAppearances },
  defaultVariants: { appearance: "default" },
  compoundVariants: [
    {
      appearance: sidebarAppearances.filter(
        (appearance) => appearance !== "default",
      ),
      className: zuiSidebarPaletteInteraction,
    },
  ],
});

export const sidebarLinkVariants = cva(
  [zuiSidebarLink, zuiSidebarInteractive],
  {
    variants: { active: { true: zuiSidebarLinkActive, false: "" } },
  },
);

export const sidebarToggleVariants = cva([
  "inline-flex size-10 shrink-0 items-center justify-center",
  zuiSidebarInteractive,
]);
