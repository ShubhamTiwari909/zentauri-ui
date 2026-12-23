"use client";
import { useId, useRef, useEffect } from "react";
import { cn } from "../../lib/utils";
import {
  zuiDateTimePickerArrow,
  zuiDateTimePickerError,
} from "../../design-system/date-time-picker";
import { dateTimePickerVariants, dateTimeControlVariants } from "./variants";
import { resolveDateTime } from "./resolve-date-time";
import type { DateTimePickerProps, DateTimeValue } from "./types";
const defaults = [
  "UTC",
  "America/Los_Angeles",
  "America/New_York",
  "Europe/London",
  "Europe/Paris",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Australia/Sydney",
];
export function DateTimePickerBase({
  value,
  onValueChange,
  timeZones = defaults,
  label = "Schedule",
  required,
  name,
  className,
  ...props
}: DateTimePickerProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { local, timeZone } = value;
  const { status, instants, instant } = resolveDateTime(value);
  const error =
    status === "gap"
      ? "This time does not exist in this time zone. Choose another time."
      : status === "invalid"
        ? "Check the date, time and time zone."
        : "";
  useEffect(() => {
    input.current?.setCustomValidity(error);
  }, [error]);
  function change(next: DateTimeValue) {
    onValueChange(next, resolveDateTime(next));
  }
  return (
    <fieldset
      {...props}
      data-slot="date-time-picker"
      className={cn(dateTimePickerVariants(), className)}
    >
      <legend className="font-semibold">{label}</legend>
      <div className="grid min-w-0 gap-3 @min-[34rem]:grid-cols-2">
        <label className="grid min-w-0 gap-1.5">
          Date and time
          <input
            ref={input}
            type="datetime-local"
            required={required}
            value={local}
            aria-invalid={!!error}
            aria-describedby={error ? id : undefined}
            className={dateTimeControlVariants()}
            onChange={(event) =>
              change({ local: event.currentTarget.value, timeZone })
            }
          />
        </label>
        <label className="grid min-w-0 gap-1.5">
          Time zone
          <span className="relative block min-w-0">
            <select
              className={cn(dateTimeControlVariants({ zone: true }))}
              value={timeZone}
              onChange={(event) =>
                change({ local, timeZone: event.target.value })
              }
            >
              {Array.from(new Set([...timeZones, timeZone])).map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              className={zuiDateTimePickerArrow}
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="m3 6 5 5 5-5" />
            </svg>
          </span>
        </label>
      </div>
      {error && (
        <p id={id} role="alert" className={zuiDateTimePickerError}>
          {error}
        </p>
      )}
      {instants.length > 1 && (
        <fieldset className="space-y-2">
          <legend>This time occurs twice. Choose an occurrence.</legend>
          {(["earlier", "later"] as const).map((occurrence, i) => (
            <label key={occurrence} className="flex items-center gap-2">
              <input
                type="radio"
                required
                name={id}
                checked={value.occurrence === occurrence}
                value={occurrence}
                onChange={() => change({ ...value, occurrence })}
              />
              {i === 0 ? "First" : "Second"} · {instants[i]!.slice(11, 16)} UTC
            </label>
          ))}
        </fieldset>
      )}
      {name && instant && <input type="hidden" name={name} value={instant} />}
    </fieldset>
  );
}
