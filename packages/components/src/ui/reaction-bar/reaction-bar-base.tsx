"use client";

import { useRef, useState } from "react";
import {
  zuiReactionBarButton,
  zuiReactionBarSelected,
} from "../../design-system/reaction-bar";
import { useControllableState } from "../../hooks/useControllableState";
import { cn } from "../../lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import type { ReactionBarProps } from "./types";
import { reactionBarVariants } from "./variants";

export function ReactionBar({
  reactions,
  value,
  defaultValue = [],
  onValueChange,
  label = "Reactions",
  className,
}: ReactionBarProps) {
  const [selected, setSelected] = useControllableState({
    value,
    defaultValue,
    onChange: onValueChange,
  });
  const [open, setOpen] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const entries = reactions.map((reaction) => {
    const { count = 0, id } = reaction;
    const pressed = selected.includes(id);
    const total =
      (Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0) +
      Number(pressed);
    return { ...reaction, pressed, total };
  });
  const available = entries.filter(({ total }) => total === 0);

  function toggle(id: string) {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((current) => current !== id)
        : [...previous, id],
    );
  }

  return (
    <div
      role="group"
      aria-label={label}
      data-slot="reaction-bar"
      className={cn(reactionBarVariants(), className)}
    >
      {entries.map(({ id, label: reactionLabel, emoji, pressed, total }) => {
        if (!total) return null;

        return (
          <button
            key={id}
            type="button"
            className={cn(zuiReactionBarButton, zuiReactionBarSelected)}
            aria-label={`${reactionLabel}, ${total} ${total === 1 ? "reaction" : "reactions"}`}
            aria-pressed={pressed}
            onClick={() => {
              if (pressed && total === 1) addButton.current?.focus();
              toggle(id);
            }}
          >
            <span aria-hidden="true">
              {emoji} {total}
            </span>
          </button>
        );
      })}
      <Popover
        open={open && available.length > 0}
        onOpenChange={(next) => setOpen(next && available.length > 0)}
      >
        <PopoverTrigger>
          <button
            ref={addButton}
            type="button"
            className={zuiReactionBarButton}
            aria-disabled={!available.length}
          >
            Add reaction
          </button>
        </PopoverTrigger>
        <PopoverContent
          aria-label="Choose a reaction"
          side="bottom"
          align="start"
          className="flex flex-wrap gap-1"
        >
          {available.map(({ id, label: reactionLabel, emoji }) => (
            <button
              key={id}
              type="button"
              className={zuiReactionBarButton}
              aria-label={reactionLabel}
              onClick={() => {
                toggle(id);
                setOpen(false);
                addButton.current?.focus();
              }}
            >
              <span aria-hidden="true">{emoji}</span>
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}
