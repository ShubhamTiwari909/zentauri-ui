"use client";

import { useId, useState } from "react";

import { zuiColorPickerFocus } from "../../design-system/color-picker";
import { useControllableState } from "../../hooks/useControllableState";
import { cn } from "../../lib/utils";
import type { ColorPickerProps } from "./types";
import { colorPickerVariants } from "./variants";

const fallbackColor = "#000000";
const hexPattern = /^#[0-9a-f]{6}$/i;

function normalizeHex(value: string) {
  return hexPattern.test(value) ? value.toLowerCase() : undefined;
}

export function ColorPickerBase({
  label,
  description,
  name,
  value,
  defaultValue = fallbackColor,
  onValueChange,
  swatches = [],
  disabled,
  appearance,
  className,
}: ColorPickerProps) {
  const id = useId();
  const [selected, setSelected] = useControllableState({
    value:
      value === undefined ? undefined : (normalizeHex(value) ?? fallbackColor),
    defaultValue: normalizeHex(defaultValue) ?? fallbackColor,
    onChange: onValueChange,
  });
  const [draft, setDraft] = useState<{ text: string; base: string } | null>(
    null,
  );
  const text = draft?.base === selected ? draft.text : selected;
  const invalid = !normalizeHex(text);
  const palette = [
    ...new Set(
      swatches.map(normalizeHex).filter((color) => color !== undefined),
    ),
  ];

  function choose(color: string) {
    setDraft(null);
    setSelected(color);
  }

  return (
    <fieldset
      data-slot="color-picker"
      disabled={disabled}
      aria-describedby={description ? `${id}-description` : undefined}
      className={cn(
        colorPickerVariants({ appearance }),
        "min-w-0 disabled:opacity-60",
        className,
      )}
    >
      <legend className="sr-only">{label}</legend>
      <label htmlFor={`${id}-hex`} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <div className="flex min-w-0 items-center gap-2">
        <input
          type="color"
          aria-label="Choose a color"
          value={selected}
          onChange={(event) => choose(event.currentTarget.value)}
          className={cn(
            "size-10 shrink-0 cursor-pointer rounded-md border border-current/65 bg-transparent dark:border-current/25 p-1",
            zuiColorPickerFocus,
          )}
        />
        <input
          id={`${id}-hex`}
          type="text"
          name={name}
          value={text}
          pattern="#[0-9a-fA-F]{6}"
          required
          spellCheck={false}
          autoComplete="off"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={(event) => {
            const next = event.currentTarget.value;
            const color = normalizeHex(next);
            if (color) choose(color);
            else setDraft({ text: next, base: selected });
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && draft) {
              event.preventDefault();
              setDraft(null);
            }
          }}
          className={cn(
            "min-h-10 min-w-0 flex-1 rounded-md border border-current/65 bg-transparent dark:border-current/25 px-3 py-2 font-mono text-base",
            zuiColorPickerFocus,
          )}
        />
      </div>
      {invalid && (
        <p id={`${id}-error`} className="mt-2 text-sm">
          Enter a hex color such as #2563eb.
        </p>
      )}
      {description && (
        <p id={`${id}-description`} className="mt-2 text-sm">
          {description}
        </p>
      )}
      {palette.length > 0 && (
        <div
          role="group"
          aria-label="Color swatches"
          className="mt-3 flex flex-wrap gap-2"
        >
          {palette.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Use ${color}`}
              aria-pressed={selected === color}
              onClick={() => choose(color)}
              className={cn(
                "grid size-8 place-items-center rounded-md border border-current/25 aria-pressed:border-current",
                zuiColorPickerFocus,
              )}
            >
              <span
                aria-hidden="true"
                className="size-5 rounded-sm border border-black/25"
                style={{ backgroundColor: color }}
              />
            </button>
          ))}
        </div>
      )}
    </fieldset>
  );
}
