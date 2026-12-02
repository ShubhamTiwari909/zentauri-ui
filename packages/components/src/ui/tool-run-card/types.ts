import type { VariantProps } from "class-variance-authority";

import type {
  zuiToolRunCardAppearances,
  zuiToolRunCardStatuses,
} from "../../design-system/tool-run-card";
import type { toolRunCardVariants } from "./variants";

export type ToolRunCardAppearance = keyof typeof zuiToolRunCardAppearances;
export type ToolRunStatus = keyof typeof zuiToolRunCardStatuses;

export type ToolRunCardProps = VariantProps<typeof toolRunCardVariants> & {
  /** Display name of the tool or step. */
  name: string;
  status: ToolRunStatus;
  description?: string;
  /** JSON-serializable tool input. */
  input?: unknown;
  /** JSON-serializable tool output. */
  output?: unknown;
  /** A user-facing message for a failed run. */
  errorMessage?: string;
  /** Shows a retry button on a failed run. The parent owns retry state. */
  onRetry?: () => void;
  className?: string;
};
