import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef } from "react";
import type { mentionInputVariants } from "./variants";

export type MentionOption = { id: string; label: string };
export type MentionToken = MentionOption & {
  trigger: string;
  /** Inclusive start and exclusive end as textarea UTF-16 offsets. */
  start: number;
  end: number;
};
export type MentionInputValue = {
  text: string;
  mentions: readonly MentionToken[];
};

export type MentionInputProps = Omit<
  ComponentPropsWithRef<"textarea">,
  "value" | "defaultValue" | "onChange"
> &
  VariantProps<typeof mentionInputVariants> & {
    value?: MentionInputValue;
    defaultValue?: MentionInputValue;
    onValueChange?: (value: MentionInputValue) => void;
    /** Defaults to @. Use # when suggesting topics. */
    trigger?: "@" | "#";
    /** Static suggestions, filtered by the text following the trigger. */
    options?: readonly MentionOption[];
    /** If provided, load suggestions instead of filtering the static options. Abort stale lookups. */
    loadOptions?: (
      query: string,
      signal: AbortSignal,
    ) => Promise<readonly MentionOption[]>;
    debounceMs?: number;
    /** Accessible name of the suggestion list. */
    suggestionsLabel?: string;
    /** Classes applied to the wrapper around the textarea and suggestion list. */
    containerClassName?: string;
  };
