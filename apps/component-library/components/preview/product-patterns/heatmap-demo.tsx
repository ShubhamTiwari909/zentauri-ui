"use client";

import { useState } from "react";
import {
  ActivityHeatmap,
  activityHeatmapAppearances,
  type ActivityHeatmapAppearance,
  type ActivityDay,
} from "@zentauri-ui/zentauri-components/charts/activity-heatmap";

const data = Array.from({ length: 147 }, (_, index) => ({
  date: new Date(Date.UTC(2026, 6, index + 1)).toISOString().slice(0, 10),
  value:
    index % 7 < 2 || index % 11 < 2
      ? 0
      : (index * 17 + Math.floor(index / 7)) % 23,
}));

export default function HeatmapDemo() {
  const [appearance, setAppearance] =
    useState<ActivityHeatmapAppearance>("default");
  const [selected, setSelected] = useState<ActivityDay>();
  return (
    <div className="space-y-4">
      <label className="flex w-fit flex-wrap items-center gap-2 text-sm font-medium">
        Appearance
        <select
          value={appearance}
          onChange={(event) =>
            setAppearance(event.target.value as ActivityHeatmapAppearance)
          }
          className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal capitalize text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
        >
          {activityHeatmapAppearances.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <ActivityHeatmap
        appearance={appearance}
        data={data}
        label="Deployments by day"
        selectedDate={selected?.date}
        onDaySelect={setSelected}
      />
      <p role="status" className="text-sm tabular-nums">
        {selected
          ? `${selected.date} · ${selected.value} deployments`
          : "Select a day to see its deployment count."}
      </p>
    </div>
  );
}
