"use client";
import { useState } from "react";
import { AvailabilityPicker } from "@zentauri-ui/zentauri-components/ui/availability-picker";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
const slots = [
  "2027-04-12T14:00Z",
  "2027-04-12T16:00Z",
  "2027-04-12T19:00Z",
  "2027-04-13T15:00Z",
].map((stamp, i) => ({
  id: stamp,
  start: Date.parse(stamp),
  end: Date.parse(stamp) + 1800000,
  disabled: i === 1,
}));
export function AvailabilityPickerDemo() {
  const [zone, setZone] = useState("America/New_York");
  const [value, setValue] = useState<string | null>(null);
  const [taken, setTaken] = useState<string[]>([]);
  return (
    <div className="space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap gap-2">
        {["America/New_York", "Asia/Kolkata"].map((id) => (
          <Button
            key={id}
            size="sm"
            type="button"
            appearance={zone === id ? "default" : "outline"}
            aria-pressed={zone === id}
            onClick={() => setZone(id)}
          >
            {id === "Asia/Kolkata" ? "Kolkata" : "New York"}
          </Button>
        ))}
      </div>
      <AvailabilityPicker
        label="Consultations"
        slots={slots.map((slot) => ({
          ...slot,
          disabled: slot.disabled || taken.includes(slot.id),
        }))}
        timeZone={zone}
        value={value}
        onValueChange={setValue}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={!value || taken.includes(value)}
          onClick={() => {
            if (value) setTaken([...taken, value]);
          }}
        >
          Mark unavailable
        </Button>
        <Button
          type="button"
          size="sm"
          appearance="outline"
          onClick={() => {
            setValue(null);
            setTaken([]);
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}
