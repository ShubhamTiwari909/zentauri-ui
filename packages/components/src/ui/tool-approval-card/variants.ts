import { cva } from "class-variance-authority";

import {
  zuiToolApprovalCardAppearances,
  zuiToolApprovalCardBase,
} from "../../design-system/tool-approval-card";

export const toolApprovalCardAppearances = Object.keys(
  zuiToolApprovalCardAppearances,
) as readonly (keyof typeof zuiToolApprovalCardAppearances)[];

export const toolApprovalCardVariants = cva(zuiToolApprovalCardBase, {
  variants: { appearance: zuiToolApprovalCardAppearances },
  defaultVariants: { appearance: "default" },
});
