"use client";

import { useEffect, useState } from "react";
import {
  ResponseActions,
  type ResponseFeedback,
} from "@zentauri-ui/zentauri-components/ui/response-actions";

const answers = [
  "Open the Reports tab, choose a date range, then select Export CSV.",
  "To download a report, select Reports in the sidebar. Set the dates and choose Export CSV.",
];

export function ResponseActionsDemo() {
  const [attempt, setAttempt] = useState(0);
  const [length, setLength] = useState(answers[0]!.length);
  const [running, setRunning] = useState(false);
  const [feedback, setFeedback] = useState<ResponseFeedback>(null);
  const answer = answers[attempt % answers.length]!;
  const text = answer.slice(0, length);
  const streaming = running && length < answer.length;
  useEffect(() => {
    if (!streaming) return;
    const timer = setInterval(() => setLength((n) => n + 1), 65);
    return () => clearInterval(timer);
  }, [streaming]);
  return (
    <div className="space-y-4 text-slate-900 dark:text-slate-100">
      <p className="text-sm font-semibold">How do I export a report?</p>
      <p className="min-h-14 text-sm leading-6">{text}</p>
      <ResponseActions
        text={text}
        streaming={streaming}
        feedback={feedback}
        onFeedbackChange={setFeedback}
        onRetry={() => {
          setFeedback(null);
          setAttempt((n) => n + 1);
          setLength(1);
          setRunning(true);
        }}
        onStop={() => setRunning(false)}
      />
      <p role="status" className="text-xs">
        {streaming
          ? "Generating a reply…"
          : feedback
            ? feedback === "helpful"
              ? "Rated helpful"
              : "Rated not helpful"
            : length < answer.length
              ? "Generation stopped"
              : "Response complete"}
      </p>
    </div>
  );
}
