"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "../../lib/utils";
import type { ValidationSummaryProps } from "./types";
import {
  validationSummaryVariants,
  validationSummaryHeadingVariants,
  validationSummaryListVariants,
  validationSummaryLinkVariants,
} from "./variants";

export function ValidationSummaryBase({
  errors,
  heading = "Check the following errors",
  focusKey,
  className,
  ...props
}: ValidationSummaryProps) {
  const headingId = useId();
  const headingRef = useRef<HTMLParagraphElement>(null);
  const visible = errors.length > 0;
  useEffect(() => {
    if (visible && focusKey !== undefined)
      headingRef.current?.parentElement?.focus();
  }, [visible, focusKey]);
  if (!visible) return null;
  return (
    <div
      role="region"
      tabIndex={-1}
      aria-labelledby={props["aria-label"] ? undefined : headingId}
      data-slot="validation-summary"
      className={cn(validationSummaryVariants(), className)}
      {...props}
    >
      <p
        id={headingId}
        ref={headingRef}
        className={validationSummaryHeadingVariants()}
      >
        {heading}
      </p>
      <ul className={validationSummaryListVariants()}>
        {errors.map(({ fieldId, message }, index) => (
          <li key={index}>
            {fieldId ? (
              <a
                href={"#" + encodeURIComponent(fieldId)}
                className={validationSummaryLinkVariants()}
                onClick={(event) => {
                  if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.altKey ||
                    event.shiftKey
                  )
                    return;
                  const field =
                    event.currentTarget.ownerDocument.getElementById(fieldId);
                  if (field) {
                    event.preventDefault();
                    field.focus();
                  }
                }}
              >
                {message}
              </a>
            ) : (
              message
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
