"use client";

import { useState } from "react";
import { TimelineScrubber } from "@zentauri-ui/zentauri-components/ui/timeline-scrubber";

const chapters = [
  { time: 0, label: "Open recording" },
  { time: 24, label: "Load workspace" },
  { time: 54, label: "Select a task" },
  { time: 92, label: "Save changes" },
];

export default function ScrubberDemo() {
  const [time, setTime] = useState(24);
  const chapter = chapters.filter((item) => item.time <= time).at(-1);
  return (
    <div className="grid gap-8">
      <div
        role="status"
        className="min-h-20 rounded-lg border border-current/15 p-4 text-sm"
      >
        <p className="font-medium">{chapter?.label}</p>
        <p className="tabular-nums opacity-75">{time} seconds</p>
      </div>
      <TimelineScrubber
        label="Recording position"
        duration={120}
        value={time}
        onSeek={setTime}
        chapters={chapters}
      />
      <ul className="flex flex-wrap gap-2" aria-label="Chapters">
        {chapters.map((item) => (
          <li key={item.time}>
            <button
              className="rounded border border-current/20 px-2 py-1 text-xs"
              type="button"
              onClick={() => setTime(item.time)}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
