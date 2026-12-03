"use client";

import { useRef, useState } from "react";

import { zuiConversationThreadFocus } from "../../design-system/conversation-thread";
import { useIsomorphicLayoutEffect } from "../../hooks/useIsomorphicLayoutEffect";
import { useResizeObserver } from "../../hooks/useResizeObserver";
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
  const viewport = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const [showJump, setShowJump] = useState(false);
  const [setContent, contentSize] = useResizeObserver<HTMLDivElement>({
    enabled: autoFollow,
  });

  useIsomorphicLayoutEffect(() => {
    const container = viewport.current;
    if (container && autoFollow && atEnd.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, streaming, contentSize?.height, autoFollow]);

  return (
    <section
      data-slot="conversation-thread"
      aria-label={label}
      className={cn(conversationThreadVariants({ appearance }), className)}
    >
      <div
        ref={viewport}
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
        onScroll={(event) => {
          const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
          atEnd.current = scrollHeight - scrollTop - clientHeight <= 32;
          setShowJump(!atEnd.current);
        }}
      >
        <div ref={setContent}>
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
      {showJump && (
        <Button
          type="button"
          size="sm"
          appearance="outline"
          className="mt-3"
          onClick={() => {
            const container = viewport.current;
            if (container) container.scrollTop = container.scrollHeight;
            atEnd.current = true;
            setShowJump(false);
          }}
        >
          Jump to latest
        </Button>
      )}
    </section>
  );
}
