import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithoutRef, MouseEvent, ReactNode } from "react";

import type { zuiSidebarAppearances } from "../../design-system/sidebar";
import type { sidebarVariants } from "./variants";

export type SidebarAppearance = keyof typeof zuiSidebarAppearances;

export type SidebarItem = {
  href: string;
  label: string;
  /** Optional decorative icon. The link is named by its label. */
  icon?: ReactNode;
};

export type SidebarGroup = {
  label: string;
  items: readonly SidebarItem[];
};

export type SidebarLinkProps = ComponentPropsWithoutRef<"a"> & {
  href: string;
};

export type SidebarProps = VariantProps<typeof sidebarVariants> & {
  /** Visible workspace name. */
  title: string;
  /** Accessible name of the navigation landmark. */
  label?: string;
  groups: readonly SidebarGroup[];
  /** The current route, matched against the exact href of an item. */
  activeHref?: string;
  /** Controlled desktop collapsed state. */
  collapsed?: boolean;
  /** Initial desktop collapsed state when uncontrolled. */
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Called for an ordinary link activation. Prevent default for in-place navigation. */
  onNavigate?: (href: string, event: MouseEvent<HTMLAnchorElement>) => void;
  /** Render a routing link. Forward the supplied props to its anchor. */
  renderLink?: (props: SidebarLinkProps) => ReactNode;
  className?: string;
};
