import { cva } from "class-variance-authority";

import {
  zuiPromptComposerAppearances,
  zuiPromptComposerBase,
} from "../../design-system/prompt-composer";

export const promptComposerAppearances = Object.keys(
  zuiPromptComposerAppearances,
) as readonly (keyof typeof zuiPromptComposerAppearances)[];

export const promptComposerVariants = cva(zuiPromptComposerBase, {
  variants: { appearance: zuiPromptComposerAppearances },
  defaultVariants: { appearance: "default" },
});
