"use client";

import { useState } from "react";
import {
  ActivityHeatmap,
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
  const [selected, setSelected] = useState<ActivityDay>();
  return (
    <div className="space-y-4">
      <ActivityHeatmap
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
