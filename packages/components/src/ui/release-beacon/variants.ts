import { cva } from "class-variance-authority";

import {
  zuiReleaseBeaconAppearances,
  zuiReleaseBeaconBase,
  zuiReleaseBeaconSizes,
} from "../../design-system/release-beacon";

export const releaseBeaconVariants = cva(zuiReleaseBeaconBase, {
  variants: {
    appearance: zuiReleaseBeaconAppearances,
    size: zuiReleaseBeaconSizes,
  },
  defaultVariants: { appearance: "emerald", size: "md" },
});
