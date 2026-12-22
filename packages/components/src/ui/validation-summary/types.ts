import type { ComponentPropsWithRef } from "react";

export interface ValidationSummaryError {
  /** ID of a focusable control. Omit for form-wide errors. */
  fieldId?: string;
  message: string;
}

export type ValidationSummaryProps = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> & {
  /** Errors in reading order. An empty list hides the summary. */
  errors: readonly ValidationSummaryError[];
  /** Visible heading and default accessible name. */
  heading?: string;
  /** Pass the failed submission count to focus the summary after each attempt. Omit to leave focus unchanged. */
  focusKey?: string | number;
};
