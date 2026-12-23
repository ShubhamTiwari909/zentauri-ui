"use client";

import { useEffect, useState } from "react";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  ConversationThread,
  type ConversationMessage,
} from "@zentauri-ui/zentauri-components/ui/conversation-thread";
import { PromptComposer } from "@zentauri-ui/zentauri-components/ui/prompt-composer";
import {
  ResponseActions,
  type ResponseFeedback,
} from "@zentauri-ui/zentauri-components/ui/response-actions";
import { StreamingResponse } from "@zentauri-ui/zentauri-components/ui/streaming-response";

const sources = [
  {
    id: "uploads",
    title: "Upload Queue",
    href: "https://zentauri-ui.vercel.app/preview/components/upload-queue",
  },
  {
    id: "filters",
    title: "Filter Builder",
    href: "https://zentauri-ui.vercel.app/preview/components/filter-builder",
  },
];

function answerFor(question: string) {
  if (/upload|files?/i.test(question))
    return "**Upload Queue** tracks each file separately. [[uploads]]\n\n- Provide an `upload` callback.\n- Pass its `signal` to your transfer.\n- Report progress with `onProgress`.";
  if (/filter|range/i.test(question))
    return "Use **Filter Builder** for numeric ranges. [[filters]]\n\n- Set the field type to `number`.\n- Choose `between` and provide both bounds.";
  return "This local demo covers **file uploads** and **filters**. Try asking how to filter a numeric range.";
}

type Turn = {
  id: number;
  question: string;
  answer: string;
  length: number;
  stopped: boolean;
  feedback: ResponseFeedback;
};

export default function SupportAssistant() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [plain, setPlain] = useState(false);
  const latest = turns[turns.length - 1];
  const activeId =
    latest && !latest.stopped && latest.length < latest.answer.length
      ? latest.id
      : undefined;

  useEffect(() => {
    if (activeId === undefined) return;
    // Replace the timer with your transport and cancel it in the cleanup.
    const timer = setInterval(() => {
      setTurns((current) =>
        current.map((turn) =>
          turn.id === activeId && !turn.stopped
            ? { ...turn, length: Math.min(turn.answer.length, turn.length + 3) }
            : turn,
        ),
      );
    }, 90);
    return () => clearInterval(timer);
  }, [activeId]);

  function ask(question: string, retry = false) {
    if (activeId !== undefined) return;
    setTurns((current) => {
      const previous = current[current.length - 1];
      const turn: Turn = {
        id: (previous?.id ?? 0) + 1,
        question,
        answer: answerFor(question),
        length: 1,
        stopped: false,
        feedback: null,
      };
      return [...(retry ? current.slice(0, -1) : current), turn];
    });
  }

  function update(
    id: number,
    patch: Partial<Pick<Turn, "feedback" | "stopped">>,
  ) {
    setTurns((current) =>
      current.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)),
    );
  }

  const messages = turns.flatMap<ConversationMessage>((turn) => {
    const text = turn.answer.slice(0, turn.length);
    const streaming = turn.id === activeId;
    const copyText = sources.reduce(
      (value, source) => value.replace("[[" + source.id + "]]", source.href),
      text,
    );
    return [
      { id: "q" + turn.id, role: "user", content: turn.question },
      {
        id: "a" + turn.id,
        role: "assistant",
        content: (
          <div className="space-y-3">
            <StreamingResponse
              text={text}
              sources={sources}
              streaming={streaming}
              format={plain ? "plain" : "rich"}
              aria-live="off"
            />
            {turn.stopped && <p className="text-xs">Reply stopped</p>}
            <ResponseActions
              text={copyText}
              streaming={streaming}
              onStop={() => update(turn.id, { stopped: true })}
              onRetry={
                turn === latest ? () => ask(turn.question, true) : undefined
              }
              feedback={turn.feedback}
              onFeedbackChange={(feedback) => update(turn.id, { feedback })}
            />
          </div>
        ),
      },
    ];
  });
  return (
    <div className="@container min-w-0 space-y-4 text-slate-900 dark:text-slate-100">
      <p className="text-sm">
        Local answers about uploads and filters. Messages stay in this tab.
      </p>
      <div className="grid gap-2 @min-[26rem]:flex @min-[26rem]:flex-wrap">
        {["How do I upload files?", "How do I filter a range?"].map(
          (question) => (
            <Button
              type="button"
              size="sm"
              key={question}
              appearance="outline"
              disabled={activeId !== undefined}
              onClick={() => ask(question)}
            >
              {question}
            </Button>
          ),
        )}
        <Button
          type="button"
          size="sm"
          appearance={plain ? "default" : "outline"}
          aria-pressed={plain}
          onClick={() => setPlain(!plain)}
        >
          Plain text
        </Button>
      </div>
      <ConversationThread
        messages={messages}
        streaming={activeId !== undefined}
        emptyState="Choose a question or type your own."
      />
      <PromptComposer
        label="Ask about Zentauri"
        value={draft}
        onValueChange={setDraft}
        status={activeId !== undefined ? "streaming" : "idle"}
        onSend={({ text }) => {
          ask(text);
          setDraft("");
        }}
      />
    </div>
  );
}
