"use client";

import { useId } from "react";

import { zuiSourceCitationFocus } from "../../design-system/source-citation";
import { cn } from "../../lib/utils";
import type { SourceCitationListProps, SourceCitationProps } from "./types";
import { sourceCitationListVariants, sourceCitationVariants } from "./variants";

export function SourceCitationBase({
  source,
  number,
  appearance,
  className,
}: SourceCitationProps) {
  return (
    <a
      data-slot="source-citation"
      href={source.href}
      aria-label={
        number === undefined ? undefined : `Source ${number}: ${source.title}`
      }
      className={cn(
        sourceCitationVariants({ appearance }),
        zuiSourceCitationFocus,
        className,
      )}
    >
      {number === undefined ? source.title : `[${number}]`}
    </a>
  );
}

export function SourceCitationListBase({
  sources,
  label = "Sources",
  appearance,
  className,
}: SourceCitationListProps) {
  const headingId = useId();
  if (!sources.length) return null;
  return (
    <section
      data-slot="source-citation-list"
      aria-labelledby={headingId}
      className={cn(sourceCitationListVariants({ appearance }), className)}
    >
      <p id={headingId} className="font-semibold">
        {label}
      </p>
      <ol className="mt-2 list-decimal space-y-2 ps-5 text-sm">
        {sources.map((source) => (
          <li key={source.id} className="wrap-anywhere">
            <a
              href={source.href}
              className={cn(
                "rounded-sm underline underline-offset-2",
                zuiSourceCitationFocus,
              )}
            >
              {source.title}
            </a>
            {source.description && <p className="mt-1">{source.description}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
