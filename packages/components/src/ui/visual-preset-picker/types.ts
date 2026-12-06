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
  /** Initial value. Falls back to the first enabled option when needed. */
  defaultValue?: string;
  /** Called on user selection. Initial and fallback selections do not emit a change. */
  onValueChange?: (value: string) => void;
  /** Native radio group name. A unique name is generated when omitted. */
  name?: string;
  disabled?: boolean;
  className?: string;
};
