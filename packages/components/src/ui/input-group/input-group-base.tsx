"use client";

import { createContext, useContext } from "react";
import {
  zuiInputGroupAction,
  zuiInputGroupAddon,
  zuiInputGroupButton,
  zuiInputGroupControl,
  zuiInputGroupTextarea,
} from "../../design-system/input-group";
import { cn } from "../../lib/utils";
import type {
  InputGroupAddonProps,
  InputGroupButtonProps,
  InputGroupInputProps,
  InputGroupProps,
  InputGroupTextareaProps,
} from "./types";
import { inputGroupVariants } from "./variants";

const InputGroupDisabled = createContext(false);
const addonOrder = {
  "inline-start": "order-first",
  "inline-end": "order-2",
  "block-start": "order-first basis-full",
  "block-end": "order-last basis-full",
} as const;

export function InputGroupBase({
  appearance,
  disabled = false,
  children,
  className,
  ...props
}: InputGroupProps) {
  return (
    <InputGroupDisabled.Provider value={disabled}>
      <div
        {...props}
        data-slot="input-group"
        data-disabled={disabled || undefined}
        className={cn(inputGroupVariants({ appearance }), className)}
      >
        {children}
      </div>
    </InputGroupDisabled.Provider>
  );
}

export function InputGroupInput({
  className,
  disabled,
  ...props
}: InputGroupInputProps) {
  const groupDisabled = useContext(InputGroupDisabled);
  return (
    <input
      {...props}
      disabled={groupDisabled || disabled}
      data-slot="input-group-input"
      className={cn(zuiInputGroupControl, className)}
    />
  );
}

export function InputGroupTextarea({
  className,
  disabled,
  ...props
}: InputGroupTextareaProps) {
  const groupDisabled = useContext(InputGroupDisabled);
  return (
    <textarea
      {...props}
      disabled={groupDisabled || disabled}
      data-slot="input-group-textarea"
      className={cn(zuiInputGroupTextarea, className)}
    />
  );
}

export function InputGroupAddon({
  align = "inline-end",
  className,
  ...props
}: InputGroupAddonProps) {
  return (
    <div
      {...props}
      data-slot="input-group-addon"
      data-align={align}
      className={cn(zuiInputGroupAddon, addonOrder[align], className)}
    />
  );
}

export function InputGroupButton({
  className,
  disabled,
  type = "button",
  ...props
}: InputGroupButtonProps) {
  const groupDisabled = useContext(InputGroupDisabled);
  return (
    <button
      {...props}
      type={type}
      disabled={groupDisabled || disabled}
      data-slot="input-group-button"
      className={cn(
        zuiInputGroupButton,
        zuiInputGroupAction,
        "focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:opacity-40",
        className,
      )}
    />
  );
}
