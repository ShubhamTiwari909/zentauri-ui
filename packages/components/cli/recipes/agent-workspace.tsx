"use client";

import { useEffect, useId, useState } from "react";
import {
  ConversationThread,
  type ConversationMessage,
} from "@zentauri-ui/zentauri-components/ui/conversation-thread";
import {
  PromptComposer,
  type PromptComposerDraft,
} from "@zentauri-ui/zentauri-components/ui/prompt-composer";
import { Sidebar } from "@zentauri-ui/zentauri-components/ui/sidebar";
import { SourceCitation } from "@zentauri-ui/zentauri-components/ui/source-citation";
import {
  ToolApprovalCard,
  type ToolApprovalDecision,
  type ToolApprovalStatus,
} from "@zentauri-ui/zentauri-components/ui/tool-approval-card";

type Turn = {
  id: number;
  text: string;
  files: readonly string[];
  replyLength: number;
  status: ToolApprovalStatus | "streaming" | "stopped";
  decision?: ToolApprovalDecision;
};

const reply =
  "Order ORD-1047 is packed and awaiting pickup. I can send a delivery update to the customer.";
const result: Record<ToolApprovalDecision, string> = {
  approve: "Approved. The demo recorded the delivery update.",
  deny: "Denied. The delivery update was skipped.",
};

export default function AgentWorkspace() {
  const id = useId();
  const conversationId = `${id}-conversation`;
  const approvalsId = `${id}-approvals`;
  const source = {
    id: "order-record",
    title: "Order ORD-1047 record",
    href: `#${id}-order-record`,
    description: "Packed and awaiting carrier pickup.",
  };
  const [activeHref, setActiveHref] = useState(`#${conversationId}`);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<readonly File[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const latest = turns.at(-1);
  const streaming = latest?.status === "streaming";
  const awaitingDecision =
    latest?.status === "pending" || latest?.status === "submitting";

  function updateTurn(
    turn: Turn,
    update: Partial<Pick<Turn, "replyLength" | "status" | "decision">>,
  ) {
    // A timer and Stop or Approve can race. Apply the update only to its original turn.
    setTurns((current) =>
      current.map((item) => (item === turn ? { ...item, ...update } : item)),
    );
  }

  useEffect(() => {
    if (!latest) return;

    if (latest.status === "streaming") {
      const timer = setTimeout(() => {
        const nextLength = Math.min(latest.replyLength + 8, reply.length);
        updateTurn(latest, {
          replyLength: nextLength,
          status: nextLength === reply.length ? "pending" : "streaming",
        });
      }, 115);
      return () => clearTimeout(timer);
    }

    if (latest.status === "submitting") {
      const timer = setTimeout(() => {
        updateTurn(latest, {
          status: latest.decision === "approve" ? "approved" : "denied",
        });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [latest]);

  function send(draft: PromptComposerDraft) {
    setTurns((current) => {
      const previous = current.at(-1);
      if (
        previous?.status === "streaming" ||
        previous?.status === "pending" ||
        previous?.status === "submitting"
      ) {
        return current;
      }
      return [
        ...current,
        {
          id: current.length + 1,
          text: draft.text,
          files: draft.files.map((file) => file.name),
          replyLength: 0,
          status: "streaming",
        },
      ];
    });
    setText("");
    setFiles([]);
  }

  const messages: ConversationMessage[] = [
    {
      id: "welcome",
      role: "assistant",
      content: "Ask me to check the delivery status of order ORD-1047.",
    },
    ...turns.flatMap((turn): ConversationMessage[] => [
      {
        id: `${turn.id}-prompt`,
        role: "user",
        content: (
          <>
            {turn.text}
            {turn.files.length > 0 && (
              <p className="mt-1 text-sm">
                Attachments: {turn.files.join(", ")}
              </p>
            )}
          </>
        ),
      },
      {
        id: `${turn.id}-reply`,
        role: "assistant",
        content: (
          <>
            <p>
              {reply.slice(0, turn.replyLength)}
              {turn.replyLength === reply.length && (
                <>
                  {" "}
                  <SourceCitation
                    source={source}
                    number={1}
                    appearance="blue"
                  />
                </>
              )}
            </p>
            {turn.status === "stopped" && (
              <p className="text-sm">Response stopped.</p>
            )}
            {(turn.status === "approved" || turn.status === "denied") &&
              turn.decision && (
                <p className="mt-2 text-sm">{result[turn.decision]}</p>
              )}
          </>
        ),
      },
    ]),
  ];

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 min-[48rem]:flex-row dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50">
      <Sidebar
        title="Order support"
        label="Agent workspace navigation"
        activeHref={activeHref}
        onNavigate={setActiveHref}
        groups={[
          {
            label: "Workspace",
            items: [
              { label: "Conversation", href: `#${conversationId}` },
              { label: "Tool approval", href: `#${approvalsId}` },
              { label: "Sources", href: source.href },
            ],
          },
        ]}
      />
      <div className="@container min-w-0 flex-1 p-4 sm:p-6">
        <div className="grid min-w-0 items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(16rem,0.75fr)]">
          <section
            id={conversationId}
            aria-labelledby={`${id}-thread-heading`}
            tabIndex={-1}
            className="min-w-0 scroll-mt-20 space-y-3"
          >
            <h3 id={`${id}-thread-heading`} className="text-lg font-semibold">
              Conversation
            </h3>
            <ConversationThread
              label="Order support messages"
              messages={messages}
              streaming={streaming}
              viewportClassName="max-h-80"
            />
            <PromptComposer
              label="Message the agent"
              placeholder="Check order ORD-1047"
              value={text}
              onValueChange={setText}
              files={files}
              onFilesChange={setFiles}
              disabled={awaitingDecision}
              status={streaming ? "streaming" : "idle"}
              onSend={send}
              onStop={() => latest && updateTurn(latest, { status: "stopped" })}
            />
            {awaitingDecision && (
              <p className="text-sm">
                <a
                  className="underline underline-offset-4"
                  href={`#${approvalsId}`}
                >
                  Review the tool approval
                </a>{" "}
                before sending another message.
              </p>
            )}
          </section>
          <div className="min-w-0 space-y-5">
            <section
              id={approvalsId}
              aria-labelledby={`${id}-approvals-heading`}
              tabIndex={-1}
              className="min-w-0 scroll-mt-20 space-y-3"
            >
              <h3
                id={`${id}-approvals-heading`}
                className="text-lg font-semibold"
              >
                Tool approval
              </h3>
              {latest &&
              latest.status !== "streaming" &&
              latest.status !== "stopped" ? (
                <ToolApprovalCard
                  action="Send delivery update"
                  description="Review the proposed update to the customer."
                  input={{
                    orderId: "ORD-1047",
                    channel: "email",
                    status: "awaiting_pickup",
                  }}
                  status={latest.status}
                  onDecision={(decision) =>
                    updateTurn(latest, { decision, status: "submitting" })
                  }
                />
              ) : (
                <p className="rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-700">
                  The proposed action appears here after the reply finishes.
                </p>
              )}
            </section>
            <section
              id={source.href.slice(1)}
              aria-labelledby={`${id}-sources-heading`}
              tabIndex={-1}
              className="scroll-mt-20 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
            >
              <h3
                id={`${id}-sources-heading`}
                className="text-lg font-semibold"
              >
                Sources
              </h3>
              <p className="mt-2 text-sm font-medium">{source.title}</p>
              <p className="mt-1 text-sm">{source.description}</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
