import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef } from "react";

import type { releaseBeaconVariants } from "./variants";

export interface ReleaseBeaconProps extends Omit<
  ComponentPropsWithRef<"div">,
  "children" | "title"
> {
  /** The main text. Defaults to "Release ready". */
  title?: string;
  /** The completion label. Defaults to "Deployment complete". */
  statusLabel?: string;
  /** Optional target environment shown below the title. */
  environment?: string;
  /** Optional release identifier shown below the title. */
  version?: string;
  /** Optional tag for a confirmed live deployment or another release state. */
  liveLabel?: string;
  /**
   * The accent palette for the check, status label, and completion rail.
   * @default emerald
   */
  appearance?: NonNullable<
    VariantProps<typeof releaseBeaconVariants>["appearance"]
  >;
  /**
   * Controls the panel padding and spacing.
   * @default md
   */
  size?: VariantProps<typeof releaseBeaconVariants>["size"];
}
