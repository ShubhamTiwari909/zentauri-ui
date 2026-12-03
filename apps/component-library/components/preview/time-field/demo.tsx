"use client";

import { useState } from "react";
import {
  TimeField,
  timeFieldAppearances,
  type TimeFieldAppearance,
} from "@zentauri-ui/zentauri-components/ui/time-field";

import { AppearanceShowcase } from "../appearance-showcase";

function Example({ appearance }: { appearance: TimeFieldAppearance }) {
  const [booked, setBooked] = useState("");

  return (
    <form
      className="max-w-sm space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setBooked(
          String(new FormData(event.currentTarget).get("pickup") ?? ""),
        );
      }}
    >
      <TimeField
        appearance={appearance}
        label="Pickup time"
        description="Available from 9 AM to 5 PM, in local time."
        name="pickup"
        defaultValue="09:30"
        min="09:00"
        max="17:00"
        step={900}
        required
      />
      <button type="submit" className="rounded-md border px-3 py-2 text-sm">
        Book pickup
      </button>
      <p role="status" className="text-sm">
        {booked && "Pickup booked for " + booked}
      </p>
    </form>
  );
}

function exampleCode(appearance: TimeFieldAppearance) {
  return `"use client";

import { useState } from "react";
import { TimeField, type TimeFieldAppearance } from "@zentauri-ui/zentauri-components/ui/time-field";

export default function Example() {
  const appearance: TimeFieldAppearance = "${appearance}";
  const [booked, setBooked] = useState("");

  return (
    <form className="max-w-sm space-y-3" onSubmit={(event) => {
      event.preventDefault();
      setBooked(String(new FormData(event.currentTarget).get("pickup") ?? ""));
    }}>
      <TimeField
        appearance={appearance}
        label="Pickup time"
        description="Available from 9 AM to 5 PM, in local time."
        name="pickup"
        defaultValue="09:30"
        min="09:00"
        max="17:00"
        step={900}
        required
      />
      <button type="submit" className="rounded-md border px-3 py-2 text-sm">Book pickup</button>
      <p role="status" className="text-sm">{booked && "Pickup booked for " + booked}</p>
    </form>
  );
}`;
}

export function TimeFieldDemo() {
  return (
    <AppearanceShowcase
      appearances={timeFieldAppearances}
      initialAppearance="default"
      code={exampleCode}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
