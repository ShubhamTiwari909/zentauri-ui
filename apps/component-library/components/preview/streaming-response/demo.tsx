"use client";
import { useEffect, useState } from "react";
import { StreamingResponse } from "@zentauri-ui/zentauri-components/ui/streaming-response";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

const answer =
  "**Start with a conversation.** [[thread]]\n\n- Pass each reply as a message.\n- Set `streaming` while the assistant writes.\n- Add feedback controls when the reply finishes. [[actions]]";
const sources = [
  {
    id: "thread",
    title: "Conversation Thread",
    href: "/preview/components/conversation-thread",
  },
  {
    id: "actions",
    title: "Response Actions",
    href: "/preview/components/response-actions",
  },
];
export function StreamingResponseDemo() {
  const [length, setLength] = useState(answer.length);
  const [plain, setPlain] = useState(false);
  const streaming = length < answer.length;
  useEffect(() => {
    if (!streaming) return;
    const timer = setInterval(
      () => setLength((n) => Math.min(n + 2, answer.length)),
      70,
    );
    return () => clearInterval(timer);
  }, [streaming]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={streaming} onClick={() => setLength(0)}>
          Replay stream
        </Button>
        <Button
          type="button"
          aria-pressed={plain}
          appearance={plain ? "default" : "outline"}
          onClick={() => setPlain(!plain)}
        >
          Plain text
        </Button>
      </div>
      <p role="status" className="text-xs">
        {streaming ? "Streaming…" : "Response complete"}
      </p>
      <StreamingResponse
        text={answer.slice(0, length)}
        sources={sources}
        format={plain ? "plain" : "rich"}
        streaming={streaming}
      />
    </div>
  );
}
