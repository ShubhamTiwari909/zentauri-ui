export type WheelPickerOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type WheelPickerProps = {
  label: string;
  options: readonly WheelPickerOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Includes the current value in a native form. */
  name?: string;
  /** Disables scrolling, selection, and native form submission. */
  disabled?: boolean;
  className?: string;
};
