import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef } from "react";
import type { menubarVariants } from "./variants";

export type MenubarItem = {
  id: string;
  label: string;
  disabled?: boolean;
  /** Visible shortcut hint. Bind the shortcut in your application. */
  shortcut?: string;
};
export type MenubarMenu = {
  id: string;
  label: string;
  items: readonly MenubarItem[];
  disabled?: boolean;
};

export type MenubarProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "role" | "onSelect"
> &
  VariantProps<typeof menubarVariants> & {
    menus: readonly MenubarMenu[];
    /** Run an enabled item selected by keyboard or pointer. */
    onAction?: (itemId: string, menuId: string) => void;
  };
