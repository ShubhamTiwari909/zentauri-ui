import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { RichTextValue } from "./document";
import type { richTextFieldVariants } from "./variants";

export type RichTextTool =
  | "fontSize"
  | "textColor"
  | "bold"
  | "italic"
  | "strike"
  | "underline"
  | "inlineMath"
  | "blockMath"
  | "inlineCode"
  | "link"
  | "heading1"
  | "heading2"
  | "heading3"
  | "heading4"
  | "heading5"
  | "heading6"
  | "bulletList"
  | "orderedList"
  | "blockquote"
  | "codeBlock"
  | "undo"
  | "redo";

export type RichTextToolbarApi = {
  isActive: (tool: RichTextTool) => boolean;
  canRun: (tool: RichTextTool) => boolean;
  run: (tool: RichTextTool) => void;
};

export type RichTextFieldProps = VariantProps<typeof richTextFieldVariants> & {
  /** ID for the focusable editor control. */
  id?: string;
  /** Visible label attached to the editor. */
  label?: ReactNode;
  /** Accessible label when no visible label is supplied. */
  "aria-label"?: string;
  description?: ReactNode;
  error?: ReactNode;
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  /** Controlled document. Pass an empty document to clear the editor. */
  value?: RichTextValue;
  defaultValue?: RichTextValue;
  /** Runs when the document changes through editing. */
  onValueChange?: (value: RichTextValue) => void;
  /** Show a preset, an ordered list of tools, or no toolbar.
   * @default "compact"
   */
  toolbar?: "compact" | "full" | readonly RichTextTool[] | false;
  /** Replace the toolbar with your own controls using the same formatting commands. */
  renderToolbar?: (api: RichTextToolbarApi) => ReactNode;
  className?: string;
  editorClassName?: string;
};

export type RichTextContentProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | "dangerouslySetInnerHTML"
> & {
  /** Document to display. Invalid documents render the fallback. */
  value: RichTextValue;
  fallback?: ReactNode;
};
