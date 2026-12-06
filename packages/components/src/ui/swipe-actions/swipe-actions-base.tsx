"use client";

import { useId, useRef, type PointerEvent } from "react";
import { zuiSwipeActionsButton } from "../../design-system/swipe-actions";
import { useControllableState } from "../../hooks/useControllableState";
import type { SwipeActionsProps } from "./types";
import { swipeActionsVariants } from "./variants";

const swipeThreshold = 48;

export function SwipeActions({
  children,
  actions,
  label = "Row actions",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  className,
}: SwipeActionsProps) {
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const actionsId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const origin = useRef<{ id: number; x: number; y: number } | null>(null);
  const expanded = open && actions.length > 0;

  function dismiss() {
    setOpen(false);
    trigger.current?.focus();
  }

  function beginSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!actions.length || event.pointerType !== "touch" || !event.isPrimary)
      return;
    if (
      (event.target as Element).closest(
        "button, a, input, select, textarea, [contenteditable], [role=button], [role=link]",
      )
    )
      return;
    origin.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = origin.current;
    if (start?.id !== event.pointerId) return;
    origin.current = null;
    const x = event.clientX - start.x;
    const verticalDistance = Math.abs(event.clientY - start.y);
    if (Math.abs(x) < swipeThreshold || Math.abs(x) <= verticalDistance) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const reveal = rtl ? x > 0 : x < 0;
    if (reveal !== expanded) setOpen(reveal);
  }

  return (
    <div
      data-slot="swipe-actions"
      className={swipeActionsVariants({ className })}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !expanded || event.defaultPrevented)
          return;
        event.stopPropagation();
        dismiss();
      }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <div
          className="min-w-0 flex-1 touch-pan-y"
          onPointerDown={beginSwipe}
          onPointerUp={finishSwipe}
          onPointerCancel={(event) => {
            if (origin.current?.id === event.pointerId) origin.current = null;
          }}
        >
          {children}
        </div>
        {actions.length > 0 && (
          <button
            ref={trigger}
            type="button"
            className={zuiSwipeActionsButton}
            aria-label={label}
            aria-expanded={expanded}
            aria-controls={actionsId}
            onClick={() => setOpen(!expanded)}
          >
            <span aria-hidden="true">•••</span>
          </button>
        )}
      </div>
      <div
        id={actionsId}
        hidden={!expanded}
        className={expanded ? "flex flex-wrap justify-end gap-1" : undefined}
      >
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            className={zuiSwipeActionsButton}
            disabled={action.disabled}
            onClick={() => {
              dismiss();
              action.onAction();
            }}
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}
