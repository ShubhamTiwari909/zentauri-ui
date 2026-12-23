import type { DateTimeValue, DateTimeResolution } from "./types";

// Interpret calendar parts on a UTC timeline to measure the zone offset,
// independently of the host machine's local zone.
function wallTime(formatter: Intl.DateTimeFormat, instant: number) {
  const fields = Object.fromEntries(
    formatter.formatToParts(instant).map(({ type, value }) => [type, value]),
  );
  return Date.parse(
    fields.year +
      "-" +
      fields.month +
      "-" +
      fields.day +
      "T" +
      fields.hour +
      ":" +
      fields.minute +
      ":" +
      fields.second +
      "Z",
  );
}
export function resolveDateTime({
  local,
  timeZone,
  occurrence,
}: DateTimeValue): DateTimeResolution {
  if (!local) return { status: "empty", instants: [] };
  const invalid: DateTimeResolution = { status: "invalid", instants: [] };
  if (
    !/^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) ||
    !timeZone ||
    /^[+-]/.test(timeZone)
  )
    return invalid;
  const wall = Date.parse(local + ":00Z");
  if (
    !Number.isFinite(wall) ||
    new Date(wall).toISOString().slice(0, 16) !== local
  )
    return invalid;
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    return invalid;
  }
  // Sample both sides of a transition. Only exact round trips are valid,
  // including zones where the offset changes by less than an hour.
  const day = 86400000;
  const offsets = new Set(
    [wall - day, wall, wall + day].map((t) => wallTime(formatter, t) - t),
  );
  const instants = Array.from(offsets, (offset) => wall - offset)
    .filter((t) => wallTime(formatter, t) === wall)
    .sort((a, b) => a - b)
    .map((t) => new Date(t).toISOString());
  if (!instants.length) return { status: "gap", instants };
  if (instants.length > 1 && !occurrence)
    return { status: "ambiguous", instants };
  return {
    status: "valid",
    instants,
    instant: instants[occurrence === "later" ? instants.length - 1 : 0]!,
  };
}
