import { cva } from "class-variance-authority";

import {
  zuiReleaseBeaconBase,
  zuiReleaseBeaconSizes,
} from "../../design-system/release-beacon";

export const releaseBeaconVariants = cva(zuiReleaseBeaconBase, {
  variants: { size: zuiReleaseBeaconSizes },
  defaultVariants: { size: "md" },
});
