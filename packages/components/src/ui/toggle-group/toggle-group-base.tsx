"use client";

import { useState } from "react";
import {
  zuiToggleGroupAction,
  zuiToggleGroupActive,
  zuiToggleGroupFocus,
  zuiToggleGroupItem,
} from "../../design-system/toggle-group";
import { cn } from "../../lib/utils";
import { Toolbar, ToolbarToggle } from "../toolbar";
import type { ToggleGroupProps } from "./types";
import { toggleGroupVariants } from "./variants";

export function ToggleGroupBase({
  appearance,
  options,
  selectionMode = "single",
  requireSelection = false,
  value,
  defaultValue = [],
  onValueChange,
  className,
  orientation = "horizontal",
  disabled,
  ...props
}: ToggleGroupProps) {
  const [localValue, setLocalValue] = useState(defaultValue);
  const availableValues = new Set(options.map((option) => option.value));
  const values = [...new Set(value ?? localValue)].filter((item) =>
    availableValues.has(item),
  );
  const selected = selectionMode === "single" ? values.slice(0, 1) : values;

  function update(item: string, pressed: boolean) {
    if (!pressed && requireSelection && selected.length === 1) return;
    const next = pressed
      ? selectionMode === "single"
        ? [item]
        : [...selected, item]
      : selected.filter((current) => current !== item);
    if (value === undefined) setLocalValue(next);
    onValueChange?.(next);
  }

  return (
    <Toolbar
      {...props}
      data-toggle-group=""
      aria-label={
        props["aria-labelledby"]
          ? undefined
          : (props["aria-label"] ?? "Options")
      }
      aria-labelledby={props["aria-labelledby"]}
      orientation={orientation}
      disabled={disabled}
      size="sm"
      className={cn(toggleGroupVariants({ appearance }), className)}
    >
      {options.map((option) => (
        <ToolbarToggle
          key={option.value}
          disabled={option.disabled}
          aria-label={option.ariaLabel}
          pressed={selected.includes(option.value)}
          onPressedChange={(pressed) => update(option.value, pressed)}
          className={cn(
            zuiToggleGroupItem,
            zuiToggleGroupAction,
            zuiToggleGroupFocus,
            selected.includes(option.value) && zuiToggleGroupActive,
          )}
        >
          {option.label}
        </ToolbarToggle>
      ))}
    </Toolbar>
  );
}
