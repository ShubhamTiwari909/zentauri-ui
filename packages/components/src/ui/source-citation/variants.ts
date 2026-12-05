import { cva } from "class-variance-authority";

import {
  zuiSourceCitationAppearances,
  zuiSourceCitationBase,
  zuiSourceCitationListBase,
} from "../../design-system/source-citation";

export const sourceCitationAppearances = Object.keys(
  zuiSourceCitationAppearances,
) as readonly (keyof typeof zuiSourceCitationAppearances)[];

export const sourceCitationVariants = cva(zuiSourceCitationBase, {
  variants: { appearance: zuiSourceCitationAppearances },
  defaultVariants: { appearance: "default" },
});

export const sourceCitationListVariants = cva(zuiSourceCitationListBase, {
  variants: { appearance: zuiSourceCitationAppearances },
  defaultVariants: { appearance: "default" },
});
