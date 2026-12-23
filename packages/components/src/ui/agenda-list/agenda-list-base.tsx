"use client";
import { useId } from "react";
import { cn } from "../../lib/utils";
import { zuiAgendaListDay } from "../../design-system/agenda-list";
import type { AgendaEvent, AgendaListProps } from "./types";
import { agendaListVariants, agendaEventVariants } from "./variants";

export function AgendaListBase({
  events,
  timeZone = "UTC",
  locale = "en-US",
  now,
  label = "Agenda",
  emptyState = "No events scheduled.",
  className,
  ...props
}: AgendaListProps) {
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
  const ordered = events
    .filter(
      ({ start, end }) =>
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        end > start &&
        start >= -8.64e15 &&
        end <= 8.64e15,
    )
    .sort((a, b) => a.start - b.start);
  const days = new Map<string, AgendaEvent[]>();
  for (const event of ordered) {
    const date = day.format(event.start);
    const items = days.get(date) ?? [];
    items.push(event);
    days.set(date, items);
  }
  return (
    <section
      data-slot="agenda-list"
      aria-label={label}
      className={cn(agendaListVariants(), className)}
      {...props}
    >
      <p className="font-semibold">
        {label} · {timeZone}
      </p>
      {!days.size && <div role="status">{emptyState}</div>}
      {Array.from(days, ([date, items], index) => {
        const heading = id + "-" + index;
        return (
          <div key={date}>
            <h3 id={heading} className={zuiAgendaListDay}>
              {date}
            </h3>
            <ol aria-labelledby={heading} className="space-y-2">
              {items.map(
                ({ id: eventId, start, end, title, description, actions }) => {
                  const current =
                    now !== undefined && start <= now && now < end;
                  const endDay = day.format(end);
                  return (
                    <li
                      key={eventId}
                      data-slot="agenda-event"
                      data-current={current || undefined}
                      className={cn(agendaEventVariants({ current }))}
                    >
                      <div className="min-w-0 tabular-nums">
                        <time dateTime={new Date(start).toISOString()}>
                          {formatClock(start)}
                        </time>{" "}
                        <time
                          className="block"
                          dateTime={new Date(end).toISOString()}
                        >
                          to {endDay !== date && endDay + " "}
                          <span className="inline-block">
                            {formatClock(end)}
                          </span>
                        </time>
                      </div>
                      <div className="min-w-0 space-y-1">
                        {current && (
                          <p className="text-xs font-semibold">In progress</p>
                        )}
                        <p className="font-semibold">{title}</p>
                        {description != null && <div>{description}</div>}
                        {actions != null && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {actions}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                },
              )}
            </ol>
          </div>
        );
      })}
    </section>
  );
}
