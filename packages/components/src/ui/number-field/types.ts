import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithoutRef } from "react";

import type { zuiNumberFieldAppearances } from "../../design-system/number-field";
import type { numberFieldVariants } from "./variants";

export type NumberFieldAppearance = keyof typeof zuiNumberFieldAppearances;
export type NumberFieldValue = number | null;

export type NumberFieldProps = VariantProps<typeof numberFieldVariants> &
  Pick<
    ComponentPropsWithoutRef<"input">,
    "id" | "inputMode" | "placeholder" | "disabled" | "readOnly" | "required"
  > & {
    label: string;
    description?: string;
    /** Submits the committed numeric value under this name. */
    name?: string;
    /** Controlled value. Use null for an empty field. */
    value?: NumberFieldValue;
    defaultValue?: NumberFieldValue;
    /** Called when a typed value is committed or the value is stepped. */
    onValueChange?: (value: NumberFieldValue) => void;
    min?: number;
    max?: number;
    /** Increment used by the buttons and arrow keys. Defaults to 1. */
    step?: number;
    className?: string;
  };
