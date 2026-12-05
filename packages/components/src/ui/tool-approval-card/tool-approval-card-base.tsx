"use client";

import { useId } from "react";

import { zuiToolApprovalCardFocus } from "../../design-system/tool-approval-card";
import { cn } from "../../lib/utils";
import { Button } from "../buttons";
import { JsonViewer } from "../json-viewer";
import type { ToolApprovalCardProps, ToolApprovalStatus } from "./types";
import { toolApprovalCardVariants } from "./variants";

const statusLabels: Record<ToolApprovalStatus, string> = {
  pending: "Awaiting approval",
  submitting: "Recording decision…",
  approved: "Approved",
  denied: "Denied",
};

export function ToolApprovalCardBase({
  action,
  description,
  input,
  status = "pending",
  onDecision,
  errorMessage,
  appearance,
  className,
}: ToolApprovalCardProps) {
  const titleId = useId();
  const submitting = status === "submitting";
  return (
    <article
      data-slot="tool-approval-card"
      data-status={status}
      aria-labelledby={titleId}
      className={cn(toolApprovalCardVariants({ appearance }), className)}
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <h3 id={titleId} className="min-w-0 font-semibold wrap-anywhere">
          {action}
        </h3>
        <span
          role="status"
          className="rounded-full border border-current/20 px-2 py-0.5 text-xs font-medium"
        >
          {statusLabels[status]}
        </span>
      </header>
      {description && <div className="mt-2 text-sm">{description}</div>}
      {input !== undefined && (
        <details className="mt-3 min-w-0" open>
          <summary
            className={cn(
              "mb-1 w-fit cursor-pointer rounded-sm text-sm font-medium",
              zuiToolApprovalCardFocus,
            )}
          >
            Tool input
          </summary>
          <JsonViewer
            data={input}
            defaultExpandedDepth={1}
            showToolbar={false}
          />
        </details>
      )}
      {errorMessage && (
        <p role="alert" className="mt-2 text-sm">
          {errorMessage}
        </p>
      )}
      {(status === "pending" || submitting) && (
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            size="sm"
            appearance="outline"
            disabled={submitting}
            onClick={() => onDecision("deny")}
          >
            Deny
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={submitting}
            onClick={() => onDecision("approve")}
          >
            Approve
          </Button>
        </div>
      )}
    </article>
  );
}
