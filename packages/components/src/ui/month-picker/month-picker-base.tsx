"use client";

import {
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { KeyboardEvent } from "react";
import {
  zuiMonthPickerAction,
  zuiMonthPickerActive,
  zuiMonthPickerAppearances,
  zuiMonthPickerButton,
  zuiMonthPickerFocus,
  zuiMonthPickerPanel,
} from "../../design-system/month-picker";
import { cn } from "../../lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import type { MonthPickerProps, MonthRange, MonthValue } from "./types";
import { monthPickerVariants } from "./variants";

function toIndex(month: MonthValue | undefined) {
  if (!month || !/^\d{4}-(?:0[1-9]|1[0-2])$/u.test(month)) return undefined;
  return Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1;
}

function toValue(index: number): MonthValue {
  return (
    String(Math.floor(index / 12)).padStart(4, "0") +
    "-" +
    String((index % 12) + 1).padStart(2, "0")
  );
}

function toDate(index: number) {
  const date = new Date(0);
  date.setUTCFullYear(Math.floor(index / 12), index % 12, 1);
  return date;
}

function Chevron({ direction }: { direction: "down" | "left" | "right" }) {
  const rotations = {
    down: "",
    left: "rotate-90 rtl:-rotate-90",
    right: "-rotate-90 rtl:rotate-90",
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4 shrink-0", rotations[direction])}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

const columns = 3;
const lastMonth = 9999 * 12 + 11;

export function MonthPickerBase(props: MonthPickerProps) {
  const {
    appearance,
    min,
    max,
    locale,
    placeholder = "Select month",
    calendarLabel = "Choose month",
    name,
    className,
    disabled,
    type = "button",
    value,
    defaultValue,
    mode,
    onValueChange,
    onClick,
    ref,
    ...triggerProps
  } = props;
  const [localValue, setLocalValue] = useState<MonthValue | MonthRange | null>(
    defaultValue ?? null,
  );
  const selected = value === undefined ? localValue : value;
  const range =
    mode === "range" && typeof selected === "object" ? selected : null;
  const from = toIndex(
    typeof selected === "string" && mode !== "range" ? selected : range?.from,
  );
  const to = toIndex(range?.to);
  const minIndex = toIndex(min) ?? 0;
  const maxIndex = toIndex(max) ?? lastMonth;
  const clamp = (index: number) =>
    Math.max(minIndex, Math.min(index, maxIndex));
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(minIndex);
  const shouldFocus = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => trigger.current!, []);
  const gridId = useId();
  const current = clamp(cursor);
  const year = Math.floor(current / 12);
  const yearStart = year * 12;
  const formatter = new Intl.DateTimeFormat(locale, {
    calendar: "gregory",
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  });
  const shortFormatter = new Intl.DateTimeFormat(locale, {
    calendar: "gregory",
    timeZone: "UTC",
    month: "short",
  });
  const formattedFrom =
    from === undefined ? placeholder : formatter.format(toDate(from));
  const triggerLabel =
    to === undefined
      ? formattedFrom
      : formattedFrom + " – " + formatter.format(toDate(to));

  useLayoutEffect(() => {
    if (!open || !shouldFocus.current) return;
    document.getElementById(gridId + "-" + current)?.focus();
    shouldFocus.current = false;
  }, [open, current, gridId]);

  function setPopup(next: boolean) {
    if (next) {
      const now = new Date();
      shouldFocus.current = true;
      setCursor(clamp(from ?? now.getFullYear() * 12 + now.getMonth()));
    }
    setOpen(next);
  }

  function choose(index: number) {
    const month = toValue(index);
    if (mode === "range") {
      const next: MonthRange =
        from === undefined || to !== undefined
          ? { from: month }
          : index < from
            ? { from: month, to: toValue(from) }
            : { from: toValue(from), to: month };
      if (value === undefined) setLocalValue(next);
      onValueChange?.(next);
      if (!next.to) return;
    } else {
      if (value === undefined) setLocalValue(month);
      onValueChange?.(month);
    }
    setOpen(false);
    trigger.current?.focus();
  }

  function moveByKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const targets: Record<string, number> = {
      ArrowLeft: index + (rtl ? 1 : -1),
      ArrowRight: index + (rtl ? -1 : 1),
      ArrowUp: index - columns,
      ArrowDown: index + columns,
      Home: yearStart,
      End: yearStart + 11,
      PageUp: index - 12,
      PageDown: index + 12,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = clamp(target);
    if (next === current) return;
    shouldFocus.current = true;
    setCursor(next);
  }

  const actionClass = cn(
    zuiMonthPickerButton,
    zuiMonthPickerAction,
    zuiMonthPickerFocus,
  );
  return (
    <>
      <Popover open={open} onOpenChange={setPopup}>
        <PopoverTrigger>
          <button
            {...triggerProps}
            ref={trigger}
            type={type}
            disabled={disabled || minIndex > maxIndex}
            data-slot="month-picker"
            className={cn(
              monthPickerVariants({ appearance }),
              zuiMonthPickerFocus,
              "disabled:opacity-50",
              className,
            )}
            onClick={onClick}
          >
            <span className="min-w-0 wrap-anywhere">{triggerLabel}</span>
            <Chevron direction="down" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label={calendarLabel}
          className={cn(
            zuiMonthPickerAppearances[appearance ?? "default"],
            zuiMonthPickerPanel,
            "w-64",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Previous year"
              disabled={yearStart <= minIndex}
              className={actionClass}
              onClick={() => setCursor(clamp(current - 12))}
            >
              <Chevron direction="left" />
            </button>
            <span
              className="text-sm font-semibold tabular-nums"
              aria-live="polite"
            >
              {year}
            </span>
            <button
              type="button"
              aria-label="Next year"
              disabled={yearStart + 11 >= maxIndex}
              className={actionClass}
              onClick={() => setCursor(clamp(current + 12))}
            >
              <Chevron direction="right" />
            </button>
          </div>
          {mode === "range" && (
            <p className="text-xs" role="status">
              {from !== undefined && to === undefined
                ? "Choose the end month."
                : "Choose the start month."}
            </p>
          )}
          <div
            className="grid grid-cols-3 gap-1"
            role="group"
            aria-label={String(year)}
          >
            {Array.from({ length: 12 }, (_, month) => {
              const index = yearStart + month;
              const date = toDate(index);
              const inRange =
                from !== undefined && index >= from && index <= (to ?? from);
              return (
                <button
                  key={index}
                  id={gridId + "-" + index}
                  type="button"
                  aria-label={formatter.format(date)}
                  aria-pressed={inRange}
                  disabled={index < minIndex || index > maxIndex}
                  tabIndex={current === index ? 0 : -1}
                  className={cn(actionClass, inRange && zuiMonthPickerActive)}
                  onFocus={() => setCursor(index)}
                  onKeyDown={(event) => moveByKey(event, index)}
                  onClick={() => choose(index)}
                >
                  {shortFormatter.format(date)}
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
      {name &&
        (mode === "range" ? (
          <>
            <input
              type="hidden"
              name={name + ".from"}
              value={from === undefined ? "" : toValue(from)}
              disabled={disabled}
            />
            <input
              type="hidden"
              name={name + ".to"}
              value={to === undefined ? "" : toValue(to)}
              disabled={disabled}
            />
          </>
        ) : (
          <input
            type="hidden"
            name={name}
            value={from === undefined ? "" : toValue(from)}
            disabled={disabled}
          />
        ))}
    </>
  );
}
