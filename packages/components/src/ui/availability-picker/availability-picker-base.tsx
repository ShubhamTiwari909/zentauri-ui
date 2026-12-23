"use client";
import { useId } from "react";
import { cn } from "../../lib/utils";
import {
  zuiAvailabilityPickerGrid,
  zuiAvailabilityPickerInput,
} from "../../design-system/availability-picker";
import {
  availabilityPickerVariants,
  availabilitySlotVariants,
} from "./variants";
import type { AvailabilityPickerProps, AvailabilitySlot } from "./types";

function groupSlots(
  slots: readonly AvailabilitySlot[],
  day: Intl.DateTimeFormat,
) {
  const groups = new Map<string, AvailabilitySlot[]>();
  const ordered = slots
    .filter(
      ({ start, end }) =>
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        end > start &&
        start >= -8.64e15 &&
        end <= 8.64e15,
    )
    .sort((a, b) => a.start - b.start);
  for (const slot of ordered) {
    const key = day.format(slot.start);
    const group = groups.get(key) ?? [];
    group.push(slot);
    groups.set(key, group);
  }
  return groups;
}

export function AvailabilityPickerBase({
  slots,
  value,
  onValueChange,
  timeZone = "UTC",
  locale = "en-US",
  label = "Available times",
  name,
  required,
  emptyState = "No times available.",
  className,
  ...props
}: AvailabilityPickerProps) {
  const id = useId();
  let day: Intl.DateTimeFormat, clock: Intl.DateTimeFormat;
  try {
    day = new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone });
    clock = new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "shortOffset",
      timeZone,
    });
  } catch {
    return <p role="alert">Check the time zone and locale.</p>;
  }
  // ICU versions differ on whether the zero offset is GMT or GMT+0.
  const formatClock = (instant: number) =>
    clock.format(instant).replace(/GMT[+-]0(?![\d:])/g, "GMT");
  const groups = groupSlots(slots, day);
  const options = Array.from(groups.values()).flat();
  const stale =
    value !== null &&
    !options.some((slot) => slot.id === value && !slot.disabled);
  return (
    <fieldset
      {...props}
      className={cn(availabilityPickerVariants(), className)}
      data-slot="availability-picker"
    >
      <legend className="font-semibold">
        {label} · {timeZone}
      </legend>
      {stale && <p role="alert">The selected time is no longer available.</p>}
      {!options.some((slot) => !slot.disabled) && (
        <div role="status">{emptyState}</div>
      )}
      {Array.from(groups, ([date, items]) => (
        <section key={date}>
          <p className="font-medium">{date}</p>
          <div className={zuiAvailabilityPickerGrid}>
            {items.map((slot) => {
              const selected = slot.id === value && !slot.disabled;
              const endDate = day.format(slot.end);
              return (
                <label
                  key={slot.id}
                  className={availabilitySlotVariants({ selected })}
                >
                  <input
                    className={zuiAvailabilityPickerInput}
                    type="radio"
                    required={required}
                    disabled={slot.disabled}
                    name={name ?? id}
                    checked={selected}
                    value={slot.id}
                    onChange={() => onValueChange(slot.id, slot)}
                  />
                  <span className="min-w-0">
                    <span className="sr-only">{date} </span>
                    <span className="block font-medium">
                      <span className="inline-block">
                        {formatClock(slot.start)}
                      </span>{" "}
                      <span className="block @min-[16rem]/slot:inline-block">
                        – {endDate !== date && endDate + " "}
                        <span className="inline-block">
                          {formatClock(slot.end)}
                        </span>
                      </span>
                    </span>
                    {slot.label && <span className="block">{slot.label}</span>}
                    {slot.disabled && (
                      <span className="block">Unavailable</span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        </section>
      ))}
    </fieldset>
  );
}
