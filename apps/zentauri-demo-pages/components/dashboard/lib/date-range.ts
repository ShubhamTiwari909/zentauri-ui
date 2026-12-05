export type DateRange = "7d" | "30d" | "90d" | "ytd";

export const DATE_RANGES: { value: DateRange; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "ytd", label: "Year to date" },
];

export const DEFAULT_DATE_RANGE: DateRange = "30d";
/** Reference "today" for deterministic mock filtering. */
const REFERENCE = new Date("2026-06-21T00:00:00Z");

function cutoffForRange(range: DateRange): Date {
  const d = new Date(REFERENCE);
  switch (range) {
    case "7d":
      d.setUTCDate(d.getUTCDate() - 6);
      return d;
    case "30d":
      d.setUTCDate(d.getUTCDate() - 29);
      return d;
    case "90d":
      d.setUTCDate(d.getUTCDate() - 89);
      return d;
    case "ytd":
      return new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    default:
      // compile-time exhaustiveness check — adding a new DateRange without a
      // case here becomes a type error rather than a silent empty result set.
      range satisfies never;
      throw new Error(`Unhandled DateRange: ${String(range)}`);
  }
}

export function filterByIsoDate<T extends { date: string }>(
  rows: readonly T[],
  range: DateRange,
): T[] {
  const cutoff = cutoffForRange(range);
  return rows.filter((row) => {
    const date = new Date(row.date);
    return date >= cutoff && date <= REFERENCE;
  });
}

/** Slice a time series by range — longer ranges show more points. */
export function sliceSeries<T>(data: readonly T[], range: DateRange): T[] {
  const take =
    range === "7d"
      ? 2
      : range === "30d"
        ? 4
        : range === "90d"
          ? 6
          : data.length;
  return data.slice(-take);
}
