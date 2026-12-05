import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithoutRef } from "react";

import type { zuiTagInputAppearances } from "../../design-system/tag-input";
import type { tagInputVariants } from "./variants";

export type TagInputAppearance = keyof typeof zuiTagInputAppearances;

export type TagInputProps = VariantProps<typeof tagInputVariants> &
  Pick<
    ComponentPropsWithoutRef<"input">,
    | "id"
    | "inputMode"
    | "autoComplete"
    | "placeholder"
    | "disabled"
    | "readOnly"
  > & {
    /** Visible label for the text editor. */
    label: string;
    description?: string;
    /** Submits each selected tag under this name. */
    name?: string;
    /** Selected tags in controlled mode. */
    value?: readonly string[];
    /** Initial tags in uncontrolled mode. */
    defaultValue?: readonly string[];
    onValueChange?: (tags: readonly string[]) => void;
    /** Return an error message to reject an individual tag. */
    validateTag?: (tag: string) => string | undefined;
    /** Return a deduplication key. Defaults to the trimmed tag as entered. */
    getTagKey?: (tag: string) => string;
    className?: string;
  };
