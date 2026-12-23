"use client";
import { useState } from "react";
import {
  DateTimePicker,
  resolveDateTime,
  type DateTimeValue,
} from "@zentauri-ui/zentauri-components/ui/date-time-picker";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
const examples = [
  ["Regular time", "2027-04-12T09:30"],
  ["Skipped hour", "2027-03-14T02:30"],
  ["Repeated hour", "2027-11-07T01:30"],
] as const;
export function DateTimePickerDemo() {
  const [value, setValue] = useState<DateTimeValue>({
    local: examples[0][1],
    timeZone: "America/New_York",
  });
  const result = resolveDateTime(value);
  return (
    <div className="space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap gap-2">
        {examples.map(([title, local]) => (
          <Button
            key={title}
            type="button"
            appearance="outline"
            size="sm"
            onClick={() => setValue({ local, timeZone: "America/New_York" })}
          >
            {title}
          </Button>
        ))}
      </div>
      <DateTimePicker
        label="Meeting start"
        value={value}
        onValueChange={setValue}
      />
      <p role="status" className="text-sm">
        {result.instant
          ? result.instant.slice(0, 16).replace("T", " ") + " UTC"
          : result.status === "ambiguous"
            ? "Select an occurrence to continue."
            : "Choose a valid time."}
      </p>
    </div>
  );
}
