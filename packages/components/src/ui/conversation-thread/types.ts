import type { VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import type { zuiConversationThreadAppearances } from "../../design-system/conversation-thread";
import type { conversationThreadVariants } from "./variants";

export type ConversationThreadAppearance =
  keyof typeof zuiConversationThreadAppearances;

export type ConversationMessage = {
  /** Stable ID for a message, including during streaming updates. */
  id: string;
  role: "user" | "assistant" | "system";
  author?: string;
  /** Render text or compose rich content such as citations and tool runs. */
  content: ReactNode;
};

export type ConversationThreadProps = VariantProps<
  typeof conversationThreadVariants
> & {
  messages: readonly ConversationMessage[];
  label?: string;
  /** While streaming, announce status without reading every partial update. */
  streaming?: boolean;
  /** Follow updating content when the viewport is near the end. */
  autoFollow?: boolean;
  emptyState?: ReactNode;
  viewportClassName?: string;
  className?: string;
};
