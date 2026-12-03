"use client";

import { useEffect, useState } from "react";
import {
  ToolApprovalCard,
  toolApprovalCardAppearances,
  type ToolApprovalCardAppearance,
  type ToolApprovalDecision,
  type ToolApprovalStatus,
} from "@zentauri-ui/zentauri-components/ui/tool-approval-card";

import { AppearanceShowcase } from "../appearance-showcase";

function Example({ appearance }: { appearance: ToolApprovalCardAppearance }) {
  const [status, setStatus] = useState<ToolApprovalStatus>("pending");
  const [decision, setDecision] = useState<ToolApprovalDecision | null>(null);

  useEffect(() => {
    if (!decision) return;
    const timer = setTimeout(() => {
      setStatus(decision === "approve" ? "approved" : "denied");
    }, 600);
    return () => clearTimeout(timer);
  }, [decision]);

  return (
    <div className="max-w-xl space-y-3">
      <ToolApprovalCard
        appearance={appearance}
        action="Send delivery update"
        description="The agent wants to notify the customer about the revised delivery date."
        input={{
          orderId: "ORD-1047",
          deliveryDate: "2027-01-15",
          channel: "email",
        }}
        status={status}
        onDecision={(next) => {
          setStatus("submitting");
          setDecision(next);
        }}
      />
      {(status === "approved" || status === "denied") && (
        <button
          type="button"
          className="rounded-md border px-3 py-2 text-sm"
          onClick={() => {
            setDecision(null);
            setStatus("pending");
          }}
        >
          Reset decision
        </button>
      )}
    </div>
  );
}

function exampleCode(appearance: ToolApprovalCardAppearance) {
  return `"use client";

import { useEffect, useState } from "react";
import {
  ToolApprovalCard,
  type ToolApprovalCardAppearance,
  type ToolApprovalDecision,
  type ToolApprovalStatus,
} from "@zentauri-ui/zentauri-components/ui/tool-approval-card";

export default function Example() {
  const appearance: ToolApprovalCardAppearance = "${appearance}";
  const [status, setStatus] = useState<ToolApprovalStatus>("pending");
  const [decision, setDecision] = useState<ToolApprovalDecision | null>(null);

  useEffect(() => {
    if (!decision) return;
    const timer = setTimeout(() => {
      setStatus(decision === "approve" ? "approved" : "denied");
    }, 600);
    return () => clearTimeout(timer);
  }, [decision]);

  return (
    <div className="max-w-xl space-y-3">
      <ToolApprovalCard
        appearance={appearance}
        action="Send delivery update"
        description="The agent wants to notify the customer about the revised delivery date."
        input={{ orderId: "ORD-1047", deliveryDate: "2027-01-15", channel: "email" }}
        status={status}
        onDecision={(next) => {
          setStatus("submitting");
          setDecision(next);
        }}
      />
      {(status === "approved" || status === "denied") && (
        <button type="button" className="rounded-md border px-3 py-2 text-sm" onClick={() => {
          setDecision(null);
          setStatus("pending");
        }}>
          Reset decision
        </button>
      )}
    </div>
  );
}`;
}

export function ToolApprovalCardDemo() {
  return (
    <AppearanceShowcase
      appearances={toolApprovalCardAppearances}
      initialAppearance="default"
      code={exampleCode}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
