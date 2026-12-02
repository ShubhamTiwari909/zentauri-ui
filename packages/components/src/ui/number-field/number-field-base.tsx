"use client";

import { useId, useRef, useState } from "react";

import {
  zuiNumberFieldEditor,
  zuiNumberFieldError,
  zuiNumberFieldStepButton,
} from "../../design-system/number-field";
import { useControllableState } from "../../hooks/useControllableState";
import { cn } from "../../lib/utils";
import type { NumberFieldProps, NumberFieldValue } from "./types";
import { numberFieldVariants } from "./variants";

const invalidNumberMessage = "Enter a valid number.";

function parseDraft(draft: string): NumberFieldValue | undefined {
  const text = draft.trim();
  if (!text) return null;
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text))
    return undefined;
  const value = Number(text);
  return Number.isFinite(value) ? value : undefined;
}

function decimalPlaces(value: number) {
  const [significand, exponent = "0"] = String(value).split("e");
  return Math.max(
    0,
    (significand?.split(".")[1]?.length ?? 0) - Number(exponent),
  );
}

function addStep(value: number, step: number) {
  const sum = value + step;
  const precision = Math.max(decimalPlaces(value), decimalPlaces(step));
  return precision <= 100 ? Number(sum.toFixed(precision)) : sum;
}

export function NumberFieldBase({
  label,
  description,
  id,
  name,
  inputMode = "decimal",
  placeholder,
  disabled,
  readOnly,
  required,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min,
  max,
  step = 1,
  appearance,
  className,
}: NumberFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  const errorId = `${inputId}-error`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [storedValue, setValue] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  const value = Number.isFinite(storedValue) ? storedValue : null;
  const lower = Number.isFinite(min) ? min : undefined;
  const upper =
    max !== undefined && Number.isFinite(max)
      ? Math.max(max, lower ?? -Infinity)
      : undefined;
  const adjustment = Number.isFinite(step) && step > 0 ? step : 1;
  const parsed = draft === null ? value : parseDraft(draft);
  const editable = !disabled && !readOnly;

  function clamp(number: number) {
    return Math.min(upper ?? Infinity, Math.max(lower ?? -Infinity, number));
  }

  const current = parsed === undefined ? value : parsed;
  const baseline = current === null ? null : clamp(current);
  const decrease = clamp(addStep(baseline ?? 0, -adjustment));
  const increase = clamp(addStep(baseline ?? 0, adjustment));

  function discardDraft() {
    inputRef.current?.setCustomValidity("");
    setDraft(null);
    setInvalid(false);
  }

  function commit(next: NumberFieldValue) {
    if (next !== null && !Number.isFinite(next)) return;
    discardDraft();
    if (next !== value) setValue(next);
  }

  function commitDraft() {
    if (draft === null) return;
    if (parsed === undefined) {
      setInvalid(true);
      return;
    }
    commit(parsed === null ? null : clamp(parsed));
  }

  const describedBy = [
    description ? descriptionId : undefined,
    invalid ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cn("space-y-2", className)} data-slot="number-field">
      <label htmlFor={inputId} className="block text-sm font-medium">
        {label}
      </label>
      {description && (
        <p id={descriptionId} className="text-sm">
          {description}
        </p>
      )}
      <div
        data-slot="number-field-control"
        className={cn(
          numberFieldVariants({ appearance: appearance ?? "default" }),
          disabled && "opacity-65",
        )}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Decrease ${label.toLowerCase()}`}
          disabled={
            !editable || decrease === baseline || !Number.isFinite(decrease)
          }
          className={cn(zuiNumberFieldStepButton, "border-e")}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            commit(decrease);
            inputRef.current?.focus({ preventScroll: true });
          }}
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M3 8h10" />
          </svg>
        </button>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="spinbutton"
          inputMode={inputMode}
          placeholder={placeholder}
          value={draft ?? (value === null ? "" : String(value))}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          aria-valuemin={lower}
          aria-valuemax={upper}
          aria-valuenow={typeof parsed === "number" ? clamp(parsed) : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy || undefined}
          className={zuiNumberFieldEditor}
          onChange={(event) => {
            const nextDraft = event.currentTarget.value;
            event.currentTarget.setCustomValidity(
              parseDraft(nextDraft) === undefined ? invalidNumberMessage : "",
            );
            setDraft(nextDraft);
            setInvalid(false);
          }}
          onBlur={editable ? commitDraft : undefined}
          onInvalid={(event) => {
            if (event.currentTarget.validity.customError) setInvalid(true);
          }}
          onKeyDown={(event) => {
            if (
              !editable ||
              event.nativeEvent.isComposing ||
              event.keyCode === 229
            )
              return;

            const plainKey =
              !event.altKey &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey;
            if (
              plainKey &&
              (event.key === "ArrowUp" || event.key === "ArrowDown")
            ) {
              event.preventDefault();
              commit(event.key === "ArrowUp" ? increase : decrease);
            } else if (
              plainKey &&
              event.key === "Home" &&
              draft === null &&
              lower !== undefined
            ) {
              event.preventDefault();
              commit(lower);
            } else if (
              plainKey &&
              event.key === "End" &&
              draft === null &&
              upper !== undefined
            ) {
              event.preventDefault();
              commit(upper);
            } else if (event.key === "Enter" && draft !== null) {
              event.preventDefault();
              commitDraft();
            } else if (event.key === "Escape" && draft !== null) {
              event.preventDefault();
              event.stopPropagation();
              discardDraft();
            }
          }}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Increase ${label.toLowerCase()}`}
          disabled={
            !editable || increase === baseline || !Number.isFinite(increase)
          }
          className={cn(zuiNumberFieldStepButton, "border-s")}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            commit(increase);
            inputRef.current?.focus({ preventScroll: true });
          }}
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M3 8h10M8 3v10" />
          </svg>
        </button>
      </div>
      {name && (
        <input
          type="hidden"
          name={name}
          value={value ?? ""}
          disabled={disabled}
        />
      )}
      {invalid && (
        <p id={errorId} role="alert" className={zuiNumberFieldError}>
          {invalidNumberMessage}
        </p>
      )}
    </div>
  );
}
