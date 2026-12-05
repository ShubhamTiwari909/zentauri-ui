import type { LogEntry } from "@zentauri-ui/zentauri-components/ui/log-viewer";
import type { ToolRunStatus } from "@zentauri-ui/zentauri-components/ui/tool-run-card";

export type JobSnapshot = {
  status: ToolRunStatus;
  progress: number;
  logs: LogEntry[];
};

export const pendingJob: JobSnapshot = {
  status: "pending",
  progress: 0,
  logs: [],
};

export function getJobSnapshots(
  fail: boolean,
  timestamp: string,
): JobSnapshot[] {
  const logs: LogEntry[] = [
    {
      level: "info",
      timestamp,
      message: "Worker picked up the catalog indexing job.",
    },
    { level: "info", timestamp, message: "Loaded 48 sample product records." },
    {
      level: fail ? "error" : "info",
      timestamp,
      message: fail
        ? "Index write timed out. Retry the job."
        : "Validated 48 records and wrote the index.",
    },
  ];
  return [
    { status: "running", progress: 20, logs: logs.slice(0, 1) },
    { status: "running", progress: 65, logs: logs.slice(0, 2) },
    { status: fail ? "failed" : "succeeded", progress: fail ? 65 : 100, logs },
  ];
}
