import type { ComponentPropsWithRef } from "react";
export type ResponseFeedback = "helpful" | "unhelpful" | null;
export type ResponseActionsProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onCopy"
> & {
  /** Plain text for the clipboard. Omit to hide Copy. */
  text?: string;
  /** While true, only Stop is available. */
  streaming?: boolean;
  /** Controlled rating for this response. */
  feedback?: ResponseFeedback;
  /** Enable rating buttons. Selecting the same rating again emits null. */
  onFeedbackChange?: (value: ResponseFeedback) => void;
  /** Called after the clipboard write succeeds. */
  onCopy?: (text: string) => void;
  /** Ask the application to generate a replacement response. */
  onRetry?: () => void;
  /** Ask the application to cancel the active request. */
  onStop?: () => void;
  disabled?: boolean;
};
