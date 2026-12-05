import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef, ReactNode, MouseEvent } from "react";
import type { bottomNavigationVariants } from "./variants";

export type BottomNavigationItem = {
  id: string;
  href: string;
  label: string;
  icon?: ReactNode;
};

export type BottomNavigationProps = Omit<
  ComponentPropsWithRef<"nav">,
  "children" | "onSelect"
> &
  VariantProps<typeof bottomNavigationVariants> & {
    items: readonly BottomNavigationItem[];
    /** ID of the current destination. Update it when the active route changes. */
    activeId?: string;
    /** Position the navigation in normal flow, at a scroll boundary, or at the viewport edge. */
    placement?: "inline" | "sticky" | "fixed";
    /** Intercept an unmodified click for client-side routing, if needed. */
    onNavigate?: (
      item: BottomNavigationItem,
      event: MouseEvent<HTMLAnchorElement>,
    ) => void;
  };
