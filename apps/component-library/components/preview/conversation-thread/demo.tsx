"use client";

import { useEffect, useState } from "react";
import {
  ConversationThread,
  type ConversationMessage,
  conversationThreadAppearances,
  type ConversationThreadAppearance,
} from "@zentauri-ui/zentauri-components/ui/conversation-thread";

import { AppearanceShowcase } from "../appearance-showcase";

const history: ConversationMessage[] = [
  { id: "1", role: "user", content: "Where is my order?" },
  {
    id: "2",
    role: "assistant",
    content: "Order #1047 is packed and ready to ship.",
  },
  { id: "3", role: "user", content: "Can I update the delivery address?" },
  {
    id: "4",
    role: "assistant",
    content: "Yes. Send the new address before the carrier collects it.",
  },
  { id: "5", role: "user", content: "What else should I check?" },
];

const reply =
  "Confirm the city and postal code, then review the estimated arrival date. You'll receive a tracking link when the carrier collects your order.";

function Example({ appearance }: { appearance: ConversationThreadAppearance }) {
  const [length, setLength] = useState(0);
  const [streaming, setStreaming] = useState(false);

  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => {
      const next = Math.min(length + 4, reply.length);
      setLength(next);
      if (next === reply.length) setStreaming(false);
    }, 100);
    return () => clearTimeout(timer);
  }, [length, streaming]);

  const messages: ConversationMessage[] =
    length > 0
      ? [
          ...history,
          { id: "reply", role: "assistant", content: reply.slice(0, length) },
        ]
      : history;

  return (
    <div className="max-w-xl space-y-3">
      <button
        type="button"
        className="rounded-md border px-3 py-2 text-sm"
        disabled={streaming}
        onClick={() => {
          setLength(0);
          setStreaming(true);
        }}
      >
        Stream reply
      </button>
      <ConversationThread
        appearance={appearance}
        messages={messages}
        streaming={streaming}
        viewportClassName="max-h-52"
      />
    </div>
  );
}

function exampleCode(appearance: ConversationThreadAppearance) {
  return `"use client";

import { useEffect, useState } from "react";
import {
  ConversationThread,
  type ConversationMessage,
  type ConversationThreadAppearance,
} from "@zentauri-ui/zentauri-components/ui/conversation-thread";

const history: ConversationMessage[] = [
  { id: "1", role: "user", content: "Where is my order?" },
  { id: "2", role: "assistant", content: "Order #1047 is packed and ready to ship." },
  { id: "3", role: "user", content: "Can I update the delivery address?" },
  { id: "4", role: "assistant", content: "Yes. Send the new address before the carrier collects it." },
  { id: "5", role: "user", content: "What else should I check?" },
];

const reply = "Confirm the city and postal code, then review the estimated arrival date. You'll receive a tracking link when the carrier collects your order.";

export default function Example() {
  const appearance: ConversationThreadAppearance = "${appearance}";
  const [length, setLength] = useState(0);
  const [streaming, setStreaming] = useState(false);

  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => {
      const next = Math.min(length + 4, reply.length);
      setLength(next);
      if (next === reply.length) setStreaming(false);
    }, 100);
    return () => clearTimeout(timer);
  }, [length, streaming]);

  const messages: ConversationMessage[] = length > 0
    ? [...history, { id: "reply", role: "assistant", content: reply.slice(0, length) }]
    : history;

  return (
    <div className="max-w-xl space-y-3">
      <button type="button" className="rounded-md border px-3 py-2 text-sm" disabled={streaming}
        onClick={() => {
          setLength(0);
          setStreaming(true);
        }}
      >
        Stream reply
      </button>
      <ConversationThread appearance={appearance} messages={messages} streaming={streaming} viewportClassName="max-h-52" />
    </div>
  );
}`;
}

export function ConversationThreadDemo() {
  return (
    <AppearanceShowcase
      appearances={conversationThreadAppearances}
      initialAppearance="default"
      code={exampleCode}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
