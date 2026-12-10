"use client";

import { useState } from "react";
import { ToolbarOverflow } from "@zentauri-ui/zentauri-components/ui/toolbar";

export default function OverflowDemo() {
  const [action, setAction] = useState("");
  const [width, setWidth] = useState(272);
  return (
    <div className="space-y-4">
      <label className="grid max-w-sm gap-1 text-sm">
        Toolbar width ({width}px)
        <input
          type="range"
          min={72}
          max={460}
          value={width}
          onChange={(event) => setWidth(event.target.valueAsNumber)}
        />
      </label>
      <div
        className="max-w-full rounded-lg border border-current/15"
        style={{ width }}
      >
        <ToolbarOverflow
          aria-label="Document actions"
          actions={[
            {
              id: "edit",
              label: "Edit",
              priority: 2,
              onAction: () => setAction("Edit"),
            },
            {
              id: "share",
              label: "Share",
              priority: 1,
              onAction: () => setAction("Share"),
            },
            {
              id: "duplicate",
              label: "Duplicate",
              onAction: () => setAction("Duplicate"),
            },
            {
              id: "archive",
              label: "Archive",
              onAction: () => setAction("Archive"),
            },
          ]}
        />
      </div>
      <p role="status" className="text-sm">
        {action ? `Invoked ${action}.` : "Choose a document action."}
      </p>
    </div>
  );
}
