"use client";

import { useState } from "react";
import {
  ToggleGroup,
  toggleGroupAppearances,
} from "@zentauri-ui/zentauri-components/ui/toggle-group";

import { AppearanceShowcase } from "@/components/preview/appearance-showcase";

const options = [
  { value: "summary", label: "Summary" },
  { value: "detail", label: "Details" },
];

function Example({
  appearance,
}: {
  appearance: (typeof toggleGroupAppearances)[number];
}) {
  const [selected, setSelected] = useState(["summary"]);

  return (
    <div className="max-w-lg space-y-4">
      <ToggleGroup
        aria-label="Report view"
        appearance={appearance}
        value={selected}
        onValueChange={setSelected}
        requireSelection
        options={options}
      />
      <div className="border-t border-current/20 pt-3" aria-live="polite">
        {selected[0] === "summary" ? (
          <p className="text-sm">
            <strong>24 orders</strong> shipped this week.
          </p>
        ) : (
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between gap-3">
              <dt>Express shipping</dt>
              <dd>8</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Standard shipping</dt>
              <dd>16</dd>
            </div>
          </dl>
        )}
      </div>
    </div>
  );
}

const exampleCode = `"use client";

import { useState } from "react";
import { ToggleGroup } from "@zentauri-ui/zentauri-components/ui/toggle-group";

const options = [
  { value: "summary", label: "Summary" },
  { value: "detail", label: "Details" },
];

export default function Example() {
  const appearance = "__APPEARANCE__";
  const [selected, setSelected] = useState(["summary"]);

  return (
    <div className="max-w-lg space-y-4">
      <ToggleGroup
        aria-label="Report view"
        appearance={appearance}
        value={selected}
        onValueChange={setSelected}
        requireSelection
        options={options}
      />
      <div className="border-t border-current/20 pt-3" aria-live="polite">
        {selected[0] === "summary" ? (
          <p className="text-sm"><strong>24 orders</strong> shipped this week.</p>
        ) : (
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between gap-3"><dt>Express shipping</dt><dd>8</dd></div>
            <div className="flex justify-between gap-3"><dt>Standard shipping</dt><dd>16</dd></div>
          </dl>
        )}
      </div>
    </div>
  );
}`;

export function ToggleGroupDemo() {
  return (
    <AppearanceShowcase
      appearances={toggleGroupAppearances}
      initialAppearance="default"
      code={(appearance) => exampleCode.replace("__APPEARANCE__", appearance)}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
