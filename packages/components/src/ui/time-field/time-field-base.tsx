"use client";

import { useId } from "react";

import { zuiTimeFieldFocus } from "../../design-system/time-field";
import { useControllableState } from "../../hooks/useControllableState";
import { cn } from "../../lib/utils";
import type { TimeFieldProps } from "./types";
import { timeFieldVariants } from "./variants";

export function TimeFieldBase({
  label,
  description,
  id,
  name,
  value,
  defaultValue = "",
  onValueChange,
  min,
  max,
  step,
  required,
  disabled,
  readOnly,
  appearance,
  className,
}: TimeFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  const [time, setTime] = useControllableState({
    value,
    defaultValue,
    onChange: onValueChange,
  });

  return (
    <div
      data-slot="time-field"
      className={cn(timeFieldVariants({ appearance }), className)}
    >
      <label htmlFor={inputId} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <input
        type="time"
        id={inputId}
        name={name}
        value={time}
        min={min}
        max={max}
        step={step}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        aria-describedby={description ? descriptionId : undefined}
        onChange={(event) => setTime(event.currentTarget.value)}
        className={cn(
          "block min-h-10 w-full min-w-0 rounded-md border border-current/65 bg-transparent dark:border-current/25 px-3 py-2 text-base disabled:opacity-60",
          appearance === "contrast"
            ? "scheme-dark dark:scheme-light"
            : "scheme-light dark:scheme-dark",
          zuiTimeFieldFocus,
        )}
      />
      {description && (
        <p id={descriptionId} className="mt-2 text-sm">
          {description}
        </p>
      )}
    </div>
  );
}
