"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { useControllableState } from "../../hooks/useControllableState";
import { cn } from "../../lib/utils";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
} from "../modal";
import type { ConfirmationDialogProps } from "./types";
import {
  confirmationDialogActionVariants,
  confirmationDialogVariants,
} from "./variants";

export function ConfirmationDialogBase({
  title,
  description,
  triggerLabel,
  confirmLabel,
  cancelLabel = "Cancel",
  pendingLabel = "Working…",
  errorMessage = "The action failed. Try again.",
  onConfirm,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  appearance,
  className,
}: ConfirmationDialogProps) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const dialogSession = useRef(0);

  useLayoutEffect(() => {
    if (!open) setFailed(false);
    return () => {
      // A controlled close or unmount invalidates this dialog session.
      dialogSession.current += 1;
    };
  }, [open]);

  function requestOpen(next: boolean) {
    if (!inFlight.current) setOpen(next);
  }

  async function confirm() {
    if (inFlight.current) return;

    const session = dialogSession.current;
    inFlight.current = true;
    setPending(true);
    setFailed(false);
    try {
      await onConfirm();
    } catch {
      if (dialogSession.current === session) setFailed(true);
      return;
    } finally {
      inFlight.current = false;
      setPending(false);
    }

    if (dialogSession.current === session) setOpen(false);
  }

  return (
    <Modal open={open} onOpenChange={requestOpen}>
      {triggerLabel && (
        <ModalTrigger
          aria-haspopup="dialog"
          aria-expanded={open}
          className={confirmationDialogActionVariants()}
        >
          {triggerLabel}
        </ModalTrigger>
      )}
      <ModalContent
        role="alertdialog"
        size="sm"
        className={cn(
          "max-h-[calc(100dvh-2rem)] overflow-y-auto",
          confirmationDialogVariants({ appearance: appearance ?? "default" }),
          className,
        )}
      >
        <ModalHeader className="mb-0">
          <ModalTitle>{title}</ModalTitle>
          <ModalDescription className="text-inherit">
            {description}
          </ModalDescription>
        </ModalHeader>
        {failed && (
          <p
            role="alert"
            className="mt-4 rounded-md border border-current/30 px-3 py-2 text-sm"
          >
            {errorMessage}
          </p>
        )}
        <p role="status" className="sr-only">
          {pending ? pendingLabel : ""}
        </p>
        <ModalFooter className="flex-wrap">
          <button
            type="button"
            aria-disabled={pending || undefined}
            onClick={() => requestOpen(false)}
            className={confirmationDialogActionVariants({ action: "cancel" })}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            aria-disabled={pending || undefined}
            onClick={confirm}
            className={confirmationDialogActionVariants({ action: "confirm" })}
          >
            {pending ? pendingLabel : confirmLabel}
          </button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
