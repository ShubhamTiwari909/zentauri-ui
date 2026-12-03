import type { VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import type { timeFieldVariants } from "./variants";

export type TimeFieldAppearance = NonNullable<
  VariantProps<typeof timeFieldVariants>["appearance"]
>;

export type TimeFieldProps = VariantProps<typeof timeFieldVariants> & {
  label: ReactNode;
  description?: ReactNode;
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  min?: string;
  max?: string;
  step?: number | "any";
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
};
