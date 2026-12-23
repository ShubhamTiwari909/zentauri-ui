import type { ComponentPropsWithRef, ReactNode } from "react";

export type AgendaEvent = {
  id: string;
  title: string;
  /** Inclusive start and exclusive end, in Unix milliseconds. */
  start: number;
  end: number;
  description?: ReactNode;
  /** Optional links or controls associated with this event. */
  actions?: ReactNode;
};

export type AgendaListProps = Omit<
  ComponentPropsWithRef<"section">,
  "children"
> & {
  /** Events are sorted by start time. Invalid or nonpositive intervals are omitted. */
  events: readonly AgendaEvent[];
  /** IANA time zone for grouping and display. Defaults to UTC. */
  timeZone?: string;
  locale?: string;
  /** Reference instant in Unix milliseconds. Omit to disable in-progress markers. */
  now?: number;
  label?: string;
  emptyState?: ReactNode;
};
