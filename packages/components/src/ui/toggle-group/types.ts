import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { toggleGroupVariants } from "./variants";

export type ToggleGroupOption = {
  value: string;
  label: ReactNode;
  /** Accessible name when label is an icon. */
  ariaLabel?: string;
  disabled?: boolean;
};

export type ToggleGroupProps = Omit<
  ComponentPropsWithRef<"div">,
  "role" | "tabIndex" | "onChange"
> &
  VariantProps<typeof toggleGroupVariants> & {
    options: readonly ToggleGroupOption[];
    /** Single mode allows one pressed value. Multiple mode allows independent choices. */
    selectionMode?: "single" | "multiple";
    /** Keep one option selected after the user makes a selection. */
    requireSelection?: boolean;
    /** Controlled pressed values. */
    value?: readonly string[];
    /** Initial pressed values for uncontrolled use. */
    defaultValue?: readonly string[];
    onValueChange?: (values: string[]) => void;
    orientation?: "horizontal" | "vertical";
    disabled?: boolean;
  };
