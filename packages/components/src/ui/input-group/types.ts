import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef } from "react";
import type { inputGroupVariants } from "./variants";

export type InputGroupProps = ComponentPropsWithRef<"div"> &
  VariantProps<typeof inputGroupVariants> & {
    /** Disable the group’s inputs and actions, including their native form behavior. */
    disabled?: boolean;
  };

export type InputGroupInputProps = ComponentPropsWithRef<"input">;
export type InputGroupTextareaProps = ComponentPropsWithRef<"textarea">;

export type InputGroupAddonProps = ComponentPropsWithRef<"div"> & {
  /** Put an addon inline with the control or on a separate row. */
  align?: "inline-start" | "inline-end" | "block-start" | "block-end";
};

export type InputGroupButtonProps = ComponentPropsWithRef<"button">;
