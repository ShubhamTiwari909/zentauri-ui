import type { Metadata } from "next";

import { DemoPageFrame } from "@/components/workflows/demo-page-frame";
import { LiveJobMonitor } from "@/components/workflows/live-job-monitor";

export const metadata: Metadata = {
  title: "Live Job Monitor · Zentauri UI",
  description:
    "Try streamed job logs, failed-run retry, and a job activity heatmap.",
};

export default function LiveJobMonitorPage() {
  return (
    <DemoPageFrame
      title="Live Job Monitor"
      description="Run a sample catalog indexing job, follow its progress, and retry a simulated failure."
    >
      <LiveJobMonitor />
    </DemoPageFrame>
  );
}
