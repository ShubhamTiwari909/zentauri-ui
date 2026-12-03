import type { VariantProps } from "class-variance-authority";
import type { zuiPromptComposerAppearances } from "../../design-system/prompt-composer";
import type { promptComposerVariants } from "./variants";

export type PromptComposerAppearance =
  keyof typeof zuiPromptComposerAppearances;
export type PromptComposerStatus = "idle" | "submitting" | "streaming";

export type PromptComposerDraft = {
  text: string;
  files: readonly File[];
};

export type PromptComposerProps = VariantProps<
  typeof promptComposerVariants
> & {
  label?: string;
  placeholder?: string;
  /** Controlled text. The caller can clear it after sending. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Controlled attachments. Supplying onFilesChange also enables the attachment picker. */
  files?: readonly File[];
  onFilesChange?: (files: readonly File[]) => void;
  accept?: string;
  disabled?: boolean;
  /** The caller owns the request lifecycle. */
  status?: PromptComposerStatus;
  /** Receives trimmed text and the selected files. */
  onSend: (draft: PromptComposerDraft) => void;
  /** Enables the Stop button while streaming. */
  onStop?: () => void;
  className?: string;
};
