"use client";

import { useState } from "react";
import {
  TimelineScrubber,
  timelineScrubberAppearances,
  type TimelineScrubberAppearance,
} from "@zentauri-ui/zentauri-components/ui/timeline-scrubber";

const chapters = [
  { time: 0, label: "Open recording" },
  { time: 24, label: "Load workspace" },
  { time: 54, label: "Select a task" },
  { time: 92, label: "Save changes" },
];

export default function ScrubberDemo() {
  const [appearance, setAppearance] =
    useState<TimelineScrubberAppearance>("default");
  const [time, setTime] = useState(24);
  const chapter = chapters.filter((item) => item.time <= time).at(-1);
  return (
    <div className="grid gap-8">
      <label className="flex w-fit flex-wrap items-center gap-2 text-sm font-medium">
        Appearance
        <select
          value={appearance}
          onChange={(event) =>
            setAppearance(event.target.value as TimelineScrubberAppearance)
          }
          className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal capitalize text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
        >
          {timelineScrubberAppearances.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <div className="min-h-20 rounded-lg border border-current/15 p-4 text-sm">
        <p className="font-medium">{chapter?.label}</p>
        <p className="tabular-nums opacity-75">{time} seconds</p>
      </div>
      <TimelineScrubber
        appearance={appearance}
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
