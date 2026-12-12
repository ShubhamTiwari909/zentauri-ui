import type { ComponentType, ReactNode } from "react";

import {
  zuiReleaseBeaconFill,
  zuiReleaseBeaconMedallion,
  zuiReleaseBeaconMeta,
  zuiReleaseBeaconPill,
  zuiReleaseBeaconRail,
  zuiReleaseBeaconStatus,
} from "../../design-system/release-beacon";
import { cn } from "../../lib/utils";
import type { ReleaseBeaconProps } from "./types";
import { releaseBeaconVariants } from "./variants";

export type ReleaseBeaconParts = {
  Panel: ComponentType<{ className: string; children: ReactNode }>;
  Medallion: ComponentType<{ className: string; children: ReactNode }>;
  Copy: ComponentType<{ className: string; children: ReactNode }>;
  Check: ComponentType<{ d: string }>;
  Fill: ComponentType<{ className: string }>;
};

export function ReleaseBeaconBase({
  title = "Release ready",
  statusLabel = "Deployment complete",
  environment,
  version,
  liveLabel,
  appearance,
  size,
  role = "status",
  className,
  parts,
  ...props
}: ReleaseBeaconProps & { parts?: ReleaseBeaconParts }) {
  const {
    Panel = "div",
    Medallion = "span",
    Copy = "div",
    Check = "path",
    Fill = "span",
  } = parts ?? {};
  const releaseDetails = [environment, version].filter(Boolean).join(" · ");

  return (
    <div
      {...props}
      role={role}
      data-slot="release-beacon"
      className={cn("w-full min-w-0", className)}
    >
      <Panel className={releaseBeaconVariants({ appearance, size })}>
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-[1_1_12rem] items-start gap-3">
            <Medallion className={zuiReleaseBeaconMedallion}>
              <svg
                aria-hidden="true"
                className="size-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Check d="m5 12 4.5 4.5L19 7" />
              </svg>
            </Medallion>
            <Copy className="min-w-0 space-y-0.5 wrap-anywhere">
              <p className={zuiReleaseBeaconStatus}>{statusLabel}</p>
              <p className="text-lg font-semibold leading-tight tracking-tight">
                {title}
              </p>
              {releaseDetails && (
                <p className={zuiReleaseBeaconMeta}>{releaseDetails}</p>
              )}
            </Copy>
          </div>
          {liveLabel && (
            <span className={zuiReleaseBeaconPill}>
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-current"
              />
              <span className="min-w-0 wrap-anywhere">{liveLabel}</span>
            </span>
          )}
        </div>
        <div aria-hidden="true" className={zuiReleaseBeaconRail}>
          <Fill className={zuiReleaseBeaconFill} />
        </div>
      </Panel>
    </div>
  );
}
