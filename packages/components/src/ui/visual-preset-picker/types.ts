import type { ReactNode } from "react";

export type VisualPresetPickerOption = {
  value: string;
  label: string;
  /** Decorative thumbnail. Use noninteractive content. */
  thumbnail: ReactNode;
  disabled?: boolean;
};

export type VisualPresetPickerProps = {
  label: string;
  options: readonly VisualPresetPickerOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Native radio group name. A unique name is generated when omitted. */
  name?: string;
  disabled?: boolean;
  className?: string;
};
