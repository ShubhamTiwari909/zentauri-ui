"use client";

import { useEffect, useState } from "react";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@zentauri-ui/zentauri-components/ui/card";
import {
  LogViewer,
  type LogEntry,
} from "@zentauri-ui/zentauri-components/ui/log-viewer";
import { Progress } from "@zentauri-ui/zentauri-components/ui/progress";
import { ToolRunCard } from "@zentauri-ui/zentauri-components/ui/tool-run-card";

type Step = "started" | "loaded" | "succeeded" | "failed";
const steps = {
  started: {
    progress: 20,
    message: "Worker picked up the catalog indexing job.",
  },
  loaded: { progress: 65, message: "Loaded 48 sample product records." },
  succeeded: {
    progress: 100,
    message: "Validated 48 records and wrote the index.",
  },
  failed: { progress: 65, message: "Index write timed out. Retry the job." },
};

type Run = {
  id: number;
  simulateFailure: boolean;
  status: "pending" | "running" | "succeeded" | "failed";
  progress: number;
  logs: LogEntry[];
};

// The default fixture needs no network. An optional SSE endpoint can emit
// named "job" events with plain text data: started, loaded, succeeded or failed.
function subscribe(
  id: number,
  fail: boolean,
  emit: (step: Step) => void,
  endpoint?: string,
) {
  if (endpoint) {
    const url = new URL(endpoint, window.location.href);
    url.searchParams.set("run", String(id));
    const source = new EventSource(url);
    source.addEventListener("job", (event) => {
      const step = event.data;
      if (
        step === "started" ||
        step === "loaded" ||
        step === "succeeded" ||
        step === "failed"
      )
        emit(step);
      else emit("failed");
    });
    source.onerror = () => emit("failed");
    return () => source.close();
  }
  const events: Step[] = ["started", "loaded", fail ? "failed" : "succeeded"];
  const timers = events.map((step, i) =>
    setTimeout(() => emit(step), 600 * (i + 1)),
  );
  return () => timers.forEach(clearTimeout);
}

export default function LiveJobMonitor({
  endpoint,
}: { endpoint?: string } = {}) {
  const [run, setRun] = useState<Run | null>(null);
  const busy = run?.status === "running" || run?.status === "pending";
  const id = run?.id;
  const fail = run?.simulateFailure ?? false;
  useEffect(() => {
    if (!busy || id === undefined) return;
    let active = true;
    function emit(step: Step) {
      if (!active) return;
      const timestamp = new Date().toISOString();
      setRun((current) => {
        if (
          !current ||
          current.id !== id ||
          current.status === "failed" ||
          current.status === "succeeded"
        )
          return current;
        const { progress, message } = steps[step];
        if (step !== "failed" && progress <= current.progress) return current;
        return {
          ...current,
          status: step === "started" || step === "loaded" ? "running" : step,
          progress: step === "failed" ? current.progress : progress,
          logs: [
            ...current.logs,
            {
              level: step === "failed" ? "error" : "info",
              timestamp,
              message:
                step === "failed" && endpoint
                  ? "Job failed or the stream closed. Retry the job."
                  : message,
            },
          ],
        };
      });
    }
    try {
      const unsubscribe = subscribe(id, fail, emit, endpoint);
      return () => {
        active = false;
        unsubscribe();
      };
    } catch {
      emit("failed");
    }
  }, [id, fail, busy, endpoint]);

  function start(simulateFailure = false) {
    setRun((previous) => ({
      id: (previous?.id ?? 0) + 1,
      simulateFailure,
      status: "pending",
      progress: 0,
      logs: [],
    }));
  }
  const labels = {
    pending: "Waiting for worker",
    running: "Indexing catalog",
    succeeded: "Index ready",
    failed: "Indexing failed",
  };

  return (
    <div className="@container min-w-0 space-y-6 text-slate-950 dark:text-slate-50">
      <div className="grid min-w-0 items-start gap-5 @min-[48rem]:grid-cols-[minmax(17rem,1fr)_minmax(0,2fr)]">
        <Card appearance="default" rounded="lg" className="min-w-0">
          <CardHeader>
            <CardTitle as="h2">Current run</CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={busy} onClick={() => start()}>
                Run job
              </Button>
              {!endpoint && (
                <Button
                  size="sm"
                  appearance="outline"
                  disabled={busy}
                  onClick={() => start(true)}
                >
                  Simulate failure
                </Button>
              )}
            </div>
            <p role="status" className="text-sm font-medium">
              {run ? `Run ${run.id} · ${labels[run.status]}` : "Ready to start"}
            </p>
            {run && (
              <>
                <Progress label="Job progress" value={run.progress} max={100} />
                <ToolRunCard
                  name="Index sample catalog"
                  status={run.status}
                  input={{ collection: "products", records: 48 }}
                  output={
                    run.status === "succeeded" ? { indexed: 48 } : undefined
                  }
                  errorMessage={
                    run.status === "failed"
                      ? run.logs.at(-1)?.message
                      : undefined
                  }
                  onRetry={run.status === "failed" ? () => start() : undefined}
                />
              </>
            )}
          </CardBody>
        </Card>
        <Card appearance="default" rounded="lg" className="min-w-0">
          <CardHeader>
            <CardTitle as="h2">Worker logs</CardTitle>
            <CardDescription>
              Search events from the current run. Each retry starts a new log.
            </CardDescription>
          </CardHeader>
          <CardBody className="min-w-0">
            <LogViewer
              key={id}
              entries={run?.logs ?? []}
              enableSearch
              labels={{ noLogs: "Start a run to see the logs." }}
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
