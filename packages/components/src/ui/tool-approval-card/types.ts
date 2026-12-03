import type { VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import type { zuiToolApprovalCardAppearances } from "../../design-system/tool-approval-card";
import type { toolApprovalCardVariants } from "./variants";

export type ToolApprovalCardAppearance =
  keyof typeof zuiToolApprovalCardAppearances;
export type ToolApprovalDecision = "approve" | "deny";
export type ToolApprovalStatus =
  | "pending"
  | "submitting"
  | "approved"
  | "denied";

export type ToolApprovalCardProps = VariantProps<
  typeof toolApprovalCardVariants
> & {
  action: string;
  description?: ReactNode;
  /** Optional JSON-serializable input for the proposed tool call. */
  input?: unknown;
  status?: ToolApprovalStatus;
  /** The caller owns saving the decision and updating the status. */
  onDecision: (decision: ToolApprovalDecision) => void;
  errorMessage?: string;
  className?: string;
};
