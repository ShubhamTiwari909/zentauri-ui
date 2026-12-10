"use client";

import { useMemo, useRef, useState } from "react";
import { cn } from "../../lib/utils";
import { activityHeatmapVariants } from "./variants";
import {
  zuiActivityHeatmapLevels,
  zuiActivityHeatmapTintedLevels,
} from "../../design-system/activity-heatmap";
import type { ActivityDay, ActivityHeatmapProps } from "./types";

const dayLength = 86_400_000;
const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10);

function timestamp(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const time = Date.parse(`${date}T00:00:00Z`);
  return Number.isFinite(time) && isoDate(time) === date ? time : NaN;
}

function buildDays(
  data: readonly ActivityDay[],
  startDate?: string,
  endDate?: string,
) {
  const values = new Map<string, number>();
  let first = Infinity;
  let last = -Infinity;
  for (const item of data) {
    const time = timestamp(item.date);
    if (!Number.isFinite(time) || !Number.isFinite(item.value)) continue;
    values.set(item.date, Math.max(0, item.value));
    first = Math.min(first, time);
    last = Math.max(last, time);
  }

  const start = startDate ? timestamp(startDate) : first;
  const end = endDate ? timestamp(endDate) : last;
  const count = (end - start) / dayLength + 1;
  if (count > 3660 && Number.isFinite(count)) return null;
  if (!Number.isFinite(count) || count < 1) return [];

  return Array.from({ length: count }, (_, index) => {
    const date = isoDate(start + index * dayLength);
    return { date, value: values.get(date) ?? 0 };
  });
}

export function ActivityHeatmap({
  appearance = "default",
  data,
  startDate,
  endDate,
  selectedDate,
  onDaySelect,
  weekStartsOn = 0,
  locale = "en",
  label = "Daily activity",
  formatDay,
  labels,
  className,
  ...props
}: ActivityHeatmapProps) {
  const calendar = useMemo(
    () => buildDays(data, startDate, endDate),
    [data, endDate, startDate],
  );
  const days = calendar ?? [];
  const colors =
    appearance && appearance !== "default"
      ? zuiActivityHeatmapTintedLevels
      : zuiActivityHeatmapLevels;
  const max = days.reduce((highest, day) => Math.max(highest, day.value), 0);
  const [active, setActive] = useState<string>();
  const cells = useRef(new Map<string, HTMLButtonElement>());
  const activeDate = days.some((day) => day.date === active)
    ? active
    : selectedDate;
  const tabStop = days.some((day) => day.date === activeDate)
    ? activeDate
    : days[0]?.date;
  const offset = days[0]
    ? (new Date(timestamp(days[0].date)).getUTCDay() - weekStartsOn + 7) % 7
    : 0;
  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }),
    [locale],
  );
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const months = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }),
    [locale],
  );

  const weekdays = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }),
    [locale],
  );
  return (
    <div
      {...props}
      className={cn(
        activityHeatmapVariants({ appearance: appearance ?? "default" }),
        className,
      )}
      data-slot="activity-heatmap"
      data-appearance={appearance ?? "default"}
    >
      {days.length ? (
        <>
          <div role="group" aria-label={label} className="overflow-x-auto p-1">
            <div
              className="grid w-max grid-flow-col gap-1"
              style={{
                gridTemplateRows: "1.25rem repeat(7, 1.125rem)",
                gridTemplateColumns: "max-content",
                gridAutoColumns: "1.125rem",
              }}
            >
              {[1, 3, 5].map((weekday) => (
                <span
                  key={weekday}
                  aria-hidden="true"
                  className="me-1 text-xs leading-[1.125rem]"
                  style={{
                    gridRow: ((weekday - weekStartsOn + 7) % 7) + 2,
                    gridColumn: 1,
                  }}
                >
                  {weekdays.format(new Date(Date.UTC(2024, 0, 7 + weekday)))}
                </span>
              ))}
              {days.map((day, index) => {
                const row = (offset + index) % 7;
                const column = Math.floor((offset + index) / 7) + 2;
                const date = new Date(timestamp(day.date));
                const showMonth =
                  index === 0 ||
                  (row === 0 &&
                    date.getUTCDate() <= 7 &&
                    day.date.slice(0, 7) !== days[0]?.date.slice(0, 7));
                const intensity =
                  day.value === 0 ? 0 : Math.ceil((day.value / max) * 4);
                const name =
                  formatDay?.(day) ??
                  `${formatter.format(date)}: ${number.format(day.value)}`;
                return (
                  <div key={day.date} className="contents">
                    {showMonth && (
                      <span
                        aria-hidden="true"
                        className="text-xs"
                        style={{ gridRow: 1, gridColumn: column }}
                      >
                        {months.format(date)}
                      </span>
                    )}
                    <button
                      ref={(node) => {
                        if (node) cells.current.set(day.date, node);
                        else cells.current.delete(day.date);
                      }}
                      type="button"
                      title={name}
                      aria-label={name}
                      aria-pressed={
                        onDaySelect ? selectedDate === day.date : undefined
                      }
                      className={cn(
                        "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 aria-pressed:ring-2 aria-pressed:ring-current",
                        colors[intensity],
                      )}
                      style={{ gridRow: row + 2, gridColumn: column }}
                      tabIndex={tabStop === day.date ? 0 : -1}
                      onFocus={() => setActive(day.date)}
                      onClick={() => onDaySelect?.(day)}
                      onKeyDown={(event) => {
                        const rtl =
                          getComputedStyle(event.currentTarget).direction ===
                          "rtl";
                        let next: number;
                        switch (event.key) {
                          case "ArrowLeft":
                            next = index + (rtl ? 7 : -7);
                            break;
                          case "ArrowRight":
                            next = index + (rtl ? -7 : 7);
                            break;
                          case "ArrowUp":
                            next = row > 0 ? index - 1 : index;
                            break;
                          case "ArrowDown":
                            next = row < 6 ? index + 1 : index;
                            break;
                          case "Home":
                            next = 0;
                            break;
                          case "End":
                            next = days.length - 1;
                            break;
                          default:
                            return;
                        }
                        event.preventDefault();
                        const destination = days[next];
                        if (destination)
                          cells.current.get(destination.date)?.focus();
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
          <div
            className="flex items-center gap-1 text-xs"
            role="img"
            aria-label={
              labels?.legend?.(number.format(max)) ??
              `Activity intensity from 0 to ${number.format(max)}`
            }
          >
            <span className="me-1">{labels?.less ?? "Less"}</span>
            {colors.map((color) => (
              <span
                key={color}
                className={cn("size-3 rounded-sm", color)}
                aria-hidden="true"
              />
            ))}
            <span className="ms-1">{labels?.more ?? "More"}</span>
          </div>
        </>
      ) : (
        <p className="text-sm">
          {calendar === null
            ? (labels?.rangeTooLarge ??
              "Choose a date range of 3,660 days or fewer.")
            : (labels?.empty ?? "No activity to display.")}
        </p>
      )}
    </div>
  );
}
