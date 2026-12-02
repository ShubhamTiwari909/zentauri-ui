import { cva } from "class-variance-authority";

import {
  zuiConfirmationDialogAction,
  zuiConfirmationDialogAppearances,
  zuiConfirmationDialogCancel,
  zuiConfirmationDialogConfirm,
} from "../../design-system/confirmation-dialog";

export const confirmationDialogAppearances = Object.keys(
  zuiConfirmationDialogAppearances,
) as readonly (keyof typeof zuiConfirmationDialogAppearances)[];

export const confirmationDialogVariants = cva("", {
  variants: { appearance: zuiConfirmationDialogAppearances },
  defaultVariants: { appearance: "default" },
});

export const confirmationDialogActionVariants = cva(
  zuiConfirmationDialogAction,
  {
    variants: {
      action: {
        cancel: zuiConfirmationDialogCancel,
        confirm: zuiConfirmationDialogConfirm,
      },
    },
  },
);
