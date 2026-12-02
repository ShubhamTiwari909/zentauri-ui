"use client";

import { useState } from "react";
import {
  ToolRunCard,
  toolRunCardAppearances,
  type ToolRunCardAppearance,
  type ToolRunCardProps,
} from "@zentauri-ui/zentauri-components/ui/tool-run-card";

import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";

const runs = [
  {
    name: "Load order",
    status: "succeeded",
    input: { orderId: "ORD-1047" },
    output: { item: "Packing boxes", quantity: 4, destination: "Portland" },
  },
  {
    name: "Check inventory",
    status: "running",
    input: { item: "Packing boxes", quantity: 4 },
  },
  {
    name: "Estimate shipping",
    status: "failed",
    input: { destination: "Portland", packages: 1 },
    errorMessage: "The shipping estimate timed out.",
  },
  {
    name: "Prepare fulfillment summary",
    status: "pending",
    description: "Waiting for inventory and shipping results.",
  },
] satisfies ToolRunCardProps[];

function inspectorExample(appearance: ToolRunCardAppearance) {
  return `import {
  ToolRunCard,
  type ToolRunCardProps,
} from "@zentauri-ui/zentauri-components/ui/tool-run-card";

const runs: ToolRunCardProps[] = ${JSON.stringify(runs, null, 2)};

export default function AgentRunInspector() {
  return (
    <ol aria-label="Order fulfillment tool runs" className="grid gap-3">
      {runs.map((run) => (
        <li key={run.name}>
          <ToolRunCard {...run} appearance="${appearance}" />
        </li>
      ))}
    </ol>
  );
}`;
}

export function AgentRunInspector() {
  const [appearance, setAppearance] =
    useState<ToolRunCardAppearance>("default");

  return (
    <div className="space-y-4">
      <label className="flex w-fit flex-wrap items-center gap-2 text-sm font-medium">
        Appearance
        <select
          value={appearance}
          onChange={(event) =>
            setAppearance(event.target.value as ToolRunCardAppearance)
          }
          className="min-h-9 rounded-md border border-slate-300 bg-white px-3 text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus-visible:outline-blue-400"
        >
          {toolRunCardAppearances.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <PreviewCodeShowcase code={inspectorExample(appearance)}>
        <ol
          aria-label="Order fulfillment tool runs"
          className="grid max-w-3xl gap-3"
        >
          {runs.map((run) => (
            <li key={run.name}>
              <ToolRunCard {...run} appearance={appearance} />
            </li>
          ))}
        </ol>
      </PreviewCodeShowcase>
    </div>
  );
}
