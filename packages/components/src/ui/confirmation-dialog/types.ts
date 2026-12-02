import type { VariantProps } from "class-variance-authority";

import type { zuiConfirmationDialogAppearances } from "../../design-system/confirmation-dialog";
import type { confirmationDialogVariants } from "./variants";

export type ConfirmationDialogAppearance =
  keyof typeof zuiConfirmationDialogAppearances;

export type ConfirmationDialogProps = VariantProps<
  typeof confirmationDialogVariants
> & {
  title: string;
  description: string;
  /** Adds a trigger button. Supply open and onOpenChange to use an external trigger. */
  triggerLabel?: string;
  confirmLabel: string;
  cancelLabel?: string;
  pendingLabel?: string;
  /** User-facing message shown if onConfirm throws or rejects. */
  errorMessage?: string;
  /** Successful completion closes the dialog. A rejection keeps it open for retry. */
  onConfirm: () => void | Promise<void>;
  /** Controlled open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Applied to the dialog panel. */
  className?: string;
};
