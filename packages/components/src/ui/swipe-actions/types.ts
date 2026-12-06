import type { ReactNode } from "react";

export type SwipeActionsItem = {
  id: string;
  label: string;
  onAction: () => void;
  disabled?: boolean;
};

export type SwipeActionsProps = {
  children: ReactNode;
  actions: readonly SwipeActionsItem[];
  /** Accessible label for the button that reveals this row's actions. */
  label?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};
