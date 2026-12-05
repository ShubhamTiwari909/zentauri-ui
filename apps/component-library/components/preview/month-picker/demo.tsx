"use client";

import { useState } from "react";
import {
  MonthPicker,
  type MonthRange,
  monthPickerAppearances,
} from "@zentauri-ui/zentauri-components/ui/month-picker";

import { AppearanceShowcase } from "@/components/preview/appearance-showcase";

function Example({
  appearance,
}: {
  appearance: (typeof monthPickerAppearances)[number];
}) {
  const [range, setRange] = useState<MonthRange>({
    from: "2026-09",
    to: "2026-11",
  });

  return (
    <div className="space-y-3 pb-16">
      <MonthPicker
        appearance={appearance}
        mode="range"
        locale="en"
        min="2026-01"
        max="2027-12"
        value={range}
        onValueChange={setRange}
        name="billing"
      />
      <p className="text-sm tabular-nums" role="status">
        {range.to
          ? "Billing period " + range.from + " to " + range.to
          : "Start month " + range.from}
      </p>
    </div>
  );
}

const exampleCode = `"use client";

import { useState } from "react";
import { MonthPicker, type MonthRange } from "@zentauri-ui/zentauri-components/ui/month-picker";

export default function Example() {
  const appearance = "__APPEARANCE__";
  const [range, setRange] = useState<MonthRange>({ from: "2026-09", to: "2026-11" });

  return (
    <div className="space-y-3 pb-16">
      <MonthPicker
        appearance={appearance}
        mode="range"
        locale="en"
        min="2026-01"
        max="2027-12"
        value={range}
        onValueChange={setRange}
        name="billing"
      />
      <p className="text-sm tabular-nums" role="status">
        {range.to ? "Billing period " + range.from + " to " + range.to : "Start month " + range.from}
      </p>
    </div>
  );
}`;

export function MonthPickerDemo() {
  return (
    <AppearanceShowcase
      appearances={monthPickerAppearances}
      initialAppearance="default"
      code={(appearance) => exampleCode.replace("__APPEARANCE__", appearance)}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
