"use client";
import {
  FiCopy,
  FiRefreshCw,
  FiSquare,
  FiThumbsUp,
  FiThumbsDown,
} from "react-icons/fi";
import { useClipboard } from "../../hooks/useClipboard";
import { cn } from "../../lib/utils";
import type { ResponseActionsProps } from "./types";
import {
  responseActionsVariants,
  responseActionButtonVariants,
  responseActionNoticeVariants,
} from "./variants";

function CopyResponse({
  text,
  onCopy,
  disabled,
}: Pick<ResponseActionsProps, "onCopy" | "disabled"> & { text: string }) {
  const { copy, copied, error } = useClipboard();
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        className={responseActionButtonVariants()}
        onClick={async () => {
          if (await copy(text)) onCopy?.(text);
        }}
      >
        <FiCopy aria-hidden />
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </button>
      {error && (
        <span role="alert" className={responseActionNoticeVariants()}>
          Copy failed. Select the response and copy it manually.
        </span>
      )}
    </>
  );
}

export function ResponseActionsBase({
  text,
  streaming = false,
  feedback = null,
  onFeedbackChange,
  onCopy,
  onRetry,
  onStop,
  disabled,
  className,
  ...props
}: ResponseActionsProps) {
  const canCopy = !!text?.trim();
  if (streaming ? !onStop : !canCopy && !onRetry && !onFeedbackChange)
    return null;
  const button = {
    type: "button" as const,
    disabled,
    className: responseActionButtonVariants(),
  };
  return (
    <div
      role="group"
      aria-label="Response actions"
      data-slot="response-actions"
      className={cn(responseActionsVariants(), className)}
      {...props}
    >
      {streaming ? (
        <button {...button} onClick={() => onStop?.()}>
          <FiSquare aria-hidden />
          Stop
        </button>
      ) : (
        <>
          {text && canCopy && (
            <CopyResponse
              key={text}
              text={text}
              onCopy={onCopy}
              disabled={disabled}
            />
          )}
          {onRetry && (
            <button {...button} onClick={() => onRetry()}>
              <FiRefreshCw aria-hidden />
              Retry
            </button>
          )}
          {onFeedbackChange && (
            <>
              <button
                {...button}
                aria-pressed={feedback === "helpful"}
                onClick={() =>
                  onFeedbackChange(feedback === "helpful" ? null : "helpful")
                }
              >
                <FiThumbsUp aria-hidden />
                Helpful
              </button>
              <button
                {...button}
                aria-pressed={feedback === "unhelpful"}
                onClick={() =>
                  onFeedbackChange(
                    feedback === "unhelpful" ? null : "unhelpful",
                  )
                }
              >
                <FiThumbsDown aria-hidden />
                Not helpful
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
