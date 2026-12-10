import { cva } from "class-variance-authority";
import {
  zuiRichTextFieldAppearances,
  zuiRichTextFieldBase,
} from "../../design-system/rich-text-field";

export const richTextFieldVariants = cva(zuiRichTextFieldBase, {
  variants: { appearance: zuiRichTextFieldAppearances },
  defaultVariants: { appearance: "default" },
});
