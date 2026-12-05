import { cva } from "class-variance-authority";

import {
  zuiToolRunCardAppearances,
  zuiToolRunCardBase,
  zuiToolRunCardStatus,
  zuiToolRunCardStatuses,
} from "../../design-system/tool-run-card";

export const toolRunCardAppearances = Object.keys(
  zuiToolRunCardAppearances,
) as readonly (keyof typeof zuiToolRunCardAppearances)[];

export const toolRunCardVariants = cva(zuiToolRunCardBase, {
  variants: { appearance: zuiToolRunCardAppearances },
  defaultVariants: { appearance: "default" },
});

export const toolRunCardStatusVariants = cva(zuiToolRunCardStatus, {
  variants: { status: zuiToolRunCardStatuses },
});
