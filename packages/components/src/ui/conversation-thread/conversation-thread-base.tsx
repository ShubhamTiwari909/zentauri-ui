"use client";

import { zuiConversationThreadFocus } from "../../design-system/conversation-thread";
import { useScrollAnchor } from "../../hooks/useScrollAnchor";
import { cn } from "../../lib/utils";
import { Button } from "../buttons";
import type { ConversationMessage, ConversationThreadProps } from "./types";
import { conversationThreadVariants } from "./variants";

const roleLabels: Record<ConversationMessage["role"], string> = {
  user: "You",
  assistant: "Assistant",
  system: "System",
};

export function ConversationThreadBase({
  messages,
  label = "Conversation",
  streaming = false,
  autoFollow = true,
  emptyState = "No messages yet.",
  viewportClassName,
  appearance,
  className,
}: ConversationThreadProps) {
  const { viewportRef, contentRef, onScroll, isAtBottom, scrollToBottom } =
    useScrollAnchor({ follow: autoFollow, changeKey: messages });

  return (
    <section
      data-slot="conversation-thread"
      aria-label={label}
      className={cn(conversationThreadVariants({ appearance }), className)}
    >
      <div
        ref={viewportRef}
        data-slot="conversation-viewport"
        role="log"
        aria-label="Messages"
        aria-live={streaming ? "off" : "polite"}
        tabIndex={0}
        className={cn(
          "max-h-96 overflow-y-auto overscroll-contain rounded-md",
          zuiConversationThreadFocus,
          viewportClassName,
        )}
        onScroll={onScroll}
      >
        <div ref={contentRef}>
          {messages.length ? (
            <ol className="space-y-3 p-1">
              {messages.map((message) => (
                <li
                  key={message.id}
                  data-role={message.role}
                  className="min-w-0 rounded-lg border border-current/20 p-3 data-[role=user]:ms-6"
                >
                  <p className="mb-1 text-sm font-semibold">
                    {message.author ?? roleLabels[message.role]}
                  </p>
                  <div className="min-w-0 whitespace-pre-wrap wrap-anywhere">
                    {message.content}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="p-2 text-sm">{emptyState}</div>
          )}
        </div>
      </div>
      <p role="status" className={streaming ? "mt-2 text-sm" : "sr-only"}>
        {streaming ? "Assistant is responding…" : ""}
      </p>
      {!isAtBottom && (
        <Button
          type="button"
          size="sm"
          appearance="outline"
          className="mt-3"
          onClick={scrollToBottom}
        >
          Jump to latest
        </Button>
      )}
    </section>
  );
}
