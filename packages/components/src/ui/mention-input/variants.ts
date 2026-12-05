import { cva } from "class-variance-authority";
import {
  zuiMentionInputAppearances,
  zuiMentionInputBase,
} from "../../design-system/mention-input";

export const mentionInputAppearances = Object.keys(
  zuiMentionInputAppearances,
) as readonly (keyof typeof zuiMentionInputAppearances)[];

export const mentionInputVariants = cva(zuiMentionInputBase, {
  variants: { appearance: zuiMentionInputAppearances },
  defaultVariants: { appearance: "default" },
});
