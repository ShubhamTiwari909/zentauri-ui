"use client";

import { useId } from "react";
import {
  zuiVisualPresetPickerOption,
  zuiVisualPresetPickerOptionHover,
} from "../../design-system/visual-preset-picker";
import { useControllableState } from "../../hooks/useControllableState";
import { cn } from "../../lib/utils";
import type { VisualPresetPickerProps } from "./types";
import { visualPresetPickerVariants } from "./variants";

export function VisualPresetPicker({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  disabled,
  className,
}: VisualPresetPickerProps) {
  const groupId = useId();
  const firstEnabled = options.find((option) => !option.disabled)?.value;
  const [selection, select] = useControllableState({
    value,
    defaultValue: defaultValue ?? firstEnabled,
    onChange: (next) => {
      if (next !== undefined) onValueChange?.(next);
    },
  });
  const selected =
    value === undefined &&
    !options.some((option) => option.value === selection && !option.disabled)
      ? firstEnabled
      : selection;

  return (
    <fieldset
      disabled={disabled}
      data-slot="visual-preset-picker"
      className={cn(visualPresetPickerVariants(), className)}
    >
      <legend className="px-1 text-sm font-medium">{label}</legend>
      <div className="flex gap-2 overflow-x-auto p-1">
        {options.map((option) => (
          <label key={option.value} className="relative shrink-0">
            <input
              type="radio"
              name={name ?? groupId}
              value={option.value}
              className="peer sr-only"
              checked={option.value === selected}
              disabled={disabled || option.disabled}
              onChange={() => select(option.value)}
              onFocus={(event) =>
                event.currentTarget.parentElement?.scrollIntoView?.({
                  block: "nearest",
                  inline: "nearest",
                })
              }
            />
            <span
              className={cn(
                zuiVisualPresetPickerOption,
                !disabled &&
                  !option.disabled &&
                  zuiVisualPresetPickerOptionHover,
              )}
            >
              <span
                inert
                aria-hidden="true"
                className="block aspect-square overflow-hidden rounded-md"
              >
                {option.thumbnail}
              </span>
              <span className="break-words">{option.label}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
