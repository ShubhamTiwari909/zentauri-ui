import type { VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import type { colorPickerVariants } from "./variants";

export type ColorPickerAppearance = NonNullable<
  VariantProps<typeof colorPickerVariants>["appearance"]
>;

export type ColorPickerProps = VariantProps<typeof colorPickerVariants> & {
  label: ReactNode;
  description?: ReactNode;
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  swatches?: readonly string[];
  disabled?: boolean;
  className?: string;
};
