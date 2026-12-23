"use client";
import { useState } from "react";
import { AgendaList } from "@zentauri-ui/zentauri-components/ui/agenda-list";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
const start = Date.parse("2027-04-12T23:30:00Z");
const hour = 3600000;
const events = [
  {
    id: "handoff",
    title: "Engineering handoff",
    description: "Review the release checklist.",
    start,
    end: start + hour,
  },
  {
    id: "deploy",
    title: "Deployment",
    description: "Roll out the build to the test environment.",
    start: start + hour,
    end: start + 2 * hour,
  },
  {
    id: "check",
    title: "Follow-up",
    description: "Check the overnight metrics.",
    start: start + 10 * hour,
    end: start + 11 * hour,
  },
];
export function AgendaListDemo() {
  const [zone, setZone] = useState("UTC");
  const [later, setLater] = useState(false);
  return (
    <div className="@container space-y-4 text-slate-900 dark:text-slate-100">
      <div className="grid grid-cols-2 gap-2 @min-[17rem]:flex @min-[17rem]:flex-wrap">
        {["UTC", "Asia/Tokyo"].map((id) => (
          <Button
            key={id}
            type="button"
            size="sm"
            appearance={zone === id ? "default" : "outline"}
            aria-pressed={zone === id}
            onClick={() => setZone(id)}
          >
            {id === "UTC" ? "UTC" : "Tokyo"}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          appearance="outline"
          className="col-span-2"
          onClick={() => setLater(!later)}
        >
          {later ? "Reset clock" : "Advance one hour"}
        </Button>
      </div>
      <AgendaList
        label="Release schedule"
        events={events}
        timeZone={zone}
        now={start + (later ? hour : 0)}
      />
    </div>
  );
}
