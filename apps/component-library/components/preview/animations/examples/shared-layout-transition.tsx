"use client";

import { useState } from "react";
import {
  SharedLayoutGroup,
  SharedLayoutTransition,
} from "@zentauri-ui/zentauri-components/animations/shared-layout-transition";

const options = ["Inbox", "Review", "Done"];

export default function SharedLayoutExample() {
  const [selected, setSelected] = useState(options[0]);
  return (
    <SharedLayoutGroup>
      <div role="group" aria-label="Queue" className="flex flex-wrap gap-1">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={selected === option}
            onClick={() => setSelected(option)}
            className="relative isolate rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {selected === option && (
              <SharedLayoutTransition
                layoutId="selected-queue"
                aria-hidden="true"
                className="absolute inset-0 -z-10 rounded-md bg-cyan-200 dark:bg-cyan-900"
              />
            )}
            {option}
          </button>
        ))}
      </div>
    </SharedLayoutGroup>
  );
}
