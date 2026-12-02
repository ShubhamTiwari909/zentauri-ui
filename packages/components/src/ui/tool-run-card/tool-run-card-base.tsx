"use client";

import { useId } from "react";

import { zuiToolRunCardDetailsTrigger } from "../../design-system/tool-run-card";
import { cn } from "../../lib/utils";
import { Button } from "../buttons";
import { JsonViewer } from "../json-viewer";
import type { ToolRunCardProps, ToolRunStatus } from "./types";
import { toolRunCardStatusVariants, toolRunCardVariants } from "./variants";

const statusLabels: Record<ToolRunStatus, string> = {
  pending: "Pending",
  running: "Running",
  succeeded: "Succeeded",
  failed: "Failed",
};

export function ToolRunCardBase({
  name,
  status,
  description,
  input,
  output,
  errorMessage,
  onRetry,
  appearance,
  className,
}: ToolRunCardProps) {
  const titleId = useId();
  const failed = status === "failed";

  return (
    <article
      aria-labelledby={titleId}
      data-slot="tool-run-card"
      data-status={status}
      className={cn(
        toolRunCardVariants({ appearance: appearance ?? "default" }),
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <h3 id={titleId} className="min-w-0 wrap-anywhere font-semibold">
          {name}
        </h3>
        <span role="status" className={toolRunCardStatusVariants({ status })}>
          {statusLabels[status]}
        </span>
      </header>
      {description && (
        <p className="mt-1 text-sm wrap-anywhere">{description}</p>
      )}
      {failed && errorMessage && (
        <p className="mt-2 text-sm wrap-anywhere">{errorMessage}</p>
      )}
      {failed && onRetry && (
        <Button
          type="button"
          size="sm"
          appearance="outline"
          className="mt-3"
          aria-label={`Retry ${name}`}
          onClick={() => onRetry()}
        >
          Retry
        </Button>
      )}
      {(input !== undefined || output !== undefined) && (
        <details className="mt-3">
          <summary className={zuiToolRunCardDetailsTrigger}>
            Run details
          </summary>
          <div className="mt-3 grid min-w-0 grid-cols-1 gap-3">
            {input !== undefined && (
              <section aria-label="Input" className="min-w-0">
                <h4 className="mb-1 text-sm font-medium">Input</h4>
                <JsonViewer
                  data={input}
                  defaultExpandedDepth={1}
                  showToolbar={false}
                />
              </section>
            )}
            {output !== undefined && (
              <section aria-label="Output" className="min-w-0">
                <h4 className="mb-1 text-sm font-medium">Output</h4>
                <JsonViewer
                  data={output}
                  defaultExpandedDepth={1}
                  showToolbar={false}
                />
              </section>
            )}
          </div>
        </details>
      )}
    </article>
  );
}
