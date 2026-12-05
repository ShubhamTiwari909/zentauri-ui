"use client";

import { useRef, useState } from "react";
import { useEventSource } from "@zentauri-ui/zentauri-components/hooks/useEventSource";
import { StatusTransition } from "@zentauri-ui/zentauri-components/animations/status-transition";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@zentauri-ui/zentauri-components/ui/card";
import { LogViewer } from "@zentauri-ui/zentauri-components/ui/log-viewer";
import { Progress } from "@zentauri-ui/zentauri-components/ui/progress";
import { ToolRunCard } from "@zentauri-ui/zentauri-components/ui/tool-run-card";

import { pendingJob, type JobSnapshot } from "./job-snapshots";

type Run = { id: number; outcome: "success" | "failure" };
const runLabels = {
  pending: "Waiting for worker",
  running: "Indexing catalog",
  succeeded: "Index ready",
  failed: "Indexing failed",
};

export function LiveJobMonitor() {
  const nextId = useRef(0);
  const [run, setRun] = useState<Run | null>(null);
  const [finished, setFinished] = useState<JobSnapshot | null>(null);
  const stream = useEventSource(
    run && !finished
      ? `/api/demo/job-events?run=${run.id}&outcome=${run.outcome}`
      : null,
    {
      event: "job",
      parse(data) {
        const snapshot = JSON.parse(data) as JobSnapshot;
        if (snapshot.status === "succeeded" || snapshot.status === "failed")
          setFinished(snapshot);
        return snapshot;
      },
    },
  );
  const snapshot = finished ?? stream.data ?? pendingJob;
  const busy = run !== null && finished === null && stream.status !== "closed";

  function start(outcome: Run["outcome"]) {
    setFinished(null);
    setRun({ id: ++nextId.current, outcome });
  }

  return (
    <div className="space-y-6">
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(17rem,1fr)_minmax(0,2fr)]">
        <Card appearance="default" rounded="lg" className="min-w-0">
          <CardHeader>
            <CardTitle as="h2">Current run</CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={busy}
                onClick={() => start("success")}
              >
                Run job
              </Button>
              <Button
                size="sm"
                appearance="outline"
                disabled={busy}
                onClick={() => start("failure")}
              >
                Simulate failure
              </Button>
            </div>
            <StatusTransition
              status={
                stream.status === "closed"
                  ? "disconnected"
                  : run
                    ? snapshot.status
                    : "idle"
              }
              label={
                stream.status === "closed"
                  ? "Connection closed. Start a new run."
                  : run
                    ? runLabels[snapshot.status]
                    : "Ready to start"
              }
              className="text-sm font-medium"
            />
            {run && (
              <>
                <Progress
                  label="Job progress"
                  value={snapshot.progress}
                  max={100}
                />
                <ToolRunCard
                  name="Index sample catalog"
                  status={snapshot.status}
                  input={{ collection: "products", records: 48 }}
                  output={
                    snapshot.status === "succeeded"
                      ? { indexed: 48 }
                      : undefined
                  }
                  errorMessage={
                    snapshot.status === "failed"
                      ? "The demo index write timed out."
                      : undefined
                  }
                  onRetry={
                    snapshot.status === "failed"
                      ? () => start("success")
                      : undefined
                  }
                />
              </>
            )}
          </CardBody>
        </Card>
        <Card appearance="default" rounded="lg" className="min-w-0">
          <CardHeader>
            <CardTitle as="h2">Worker logs</CardTitle>
            <CardDescription>
              Events from the demo worker appear as it runs.
            </CardDescription>
          </CardHeader>
          <CardBody className="min-w-0">
            <LogViewer
              entries={snapshot.logs}
              enableSearch
              labels={{ noLogs: "Start a run to see the logs." }}
            />
          </CardBody>
        </Card>
      </div>
      <JobActivity />
    </div>
  );
}

const hours = ["00–06", "06–12", "12–18", "18–24"];
const activity = [
  { day: "Mon", runs: [4, 18, 22, 8], failures: [0, 1, 3, 1] },
  { day: "Tue", runs: [5, 20, 25, 7], failures: [1, 2, 4, 0] },
  { day: "Wed", runs: [7, 23, 27, 12], failures: [1, 4, 5, 2] },
  { day: "Thu", runs: [5, 17, 22, 9], failures: [0, 1, 2, 0] },
  { day: "Fri", runs: [6, 22, 29, 15], failures: [0, 2, 6, 3] },
  { day: "Sat", runs: [3, 8, 11, 6], failures: [0, 0, 1, 1] },
  { day: "Sun", runs: [2, 7, 9, 4], failures: [0, 1, 0, 0] },
];
const intensities = [
  "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  "bg-cyan-100 text-cyan-950 dark:bg-cyan-950 dark:text-cyan-100",
  "bg-cyan-300 text-cyan-950 dark:bg-cyan-800 dark:text-cyan-50",
  "bg-cyan-700 text-white dark:bg-cyan-400 dark:text-slate-950",
];

function JobActivity() {
  const [metric, setMetric] = useState<"runs" | "failures">("runs");
  const max = Math.max(...activity.flatMap((row) => row[metric]));

  return (
    <Card appearance="default" rounded="lg">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle as="h2">Job activity</CardTitle>
          <CardDescription>
            Sample counts from the last seven days, grouped by UTC hour.
          </CardDescription>
        </div>
        <div
          role="group"
          aria-label="Heatmap metric"
          className="flex flex-wrap gap-2"
        >
          <Button
            size="sm"
            appearance={metric === "runs" ? "default" : "outline"}
            aria-pressed={metric === "runs"}
            onClick={() => setMetric("runs")}
          >
            Runs
          </Button>
          <Button
            size="sm"
            appearance={metric === "failures" ? "default" : "outline"}
            aria-pressed={metric === "failures"}
            onClick={() => setMetric("failures")}
          >
            Failures
          </Button>
        </div>
      </CardHeader>
      <CardBody className="min-w-0 overflow-x-auto">
        <table className="w-full table-fixed border-separate border-spacing-1 text-center text-xs tabular-nums sm:text-sm">
          <caption className="sr-only">
            Sample job {metric} by day and UTC hour
          </caption>
          <thead>
            <tr>
              <th scope="col" className="text-left">
                Day
              </th>
              {hours.map((hour) => (
                <th scope="col" key={hour}>
                  {hour}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activity.map((row) => (
              <tr key={row.day}>
                <th scope="row" className="text-left font-medium">
                  {row.day}
                </th>
                {row[metric].map((value, index) => (
                  <td
                    key={hours[index]}
                    className={`rounded-md p-1.5 font-medium ${intensities[Math.ceil((value / max) * 3)]}`}
                  >
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </CardBody>
    </Card>
  );
}
