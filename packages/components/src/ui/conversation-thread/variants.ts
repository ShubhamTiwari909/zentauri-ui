import { cva } from "class-variance-authority";

import {
  zuiConversationThreadAppearances,
  zuiConversationThreadBase,
} from "../../design-system/conversation-thread";

export const conversationThreadAppearances = Object.keys(
  zuiConversationThreadAppearances,
) as readonly (keyof typeof zuiConversationThreadAppearances)[];

export const conversationThreadVariants = cva(zuiConversationThreadBase, {
  variants: { appearance: zuiConversationThreadAppearances },
  defaultVariants: { appearance: "default" },
});
