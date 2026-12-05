"use client";

import { useEffect, useState } from "react";
import {
  PromptComposer,
  promptComposerAppearances,
  type PromptComposerAppearance,
  type PromptComposerDraft,
  type PromptComposerStatus,
} from "@zentauri-ui/zentauri-components/ui/prompt-composer";

import { AppearanceShowcase } from "../appearance-showcase";

function Example({ appearance }: { appearance: PromptComposerAppearance }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<readonly File[]>([]);
  const [status, setStatus] = useState<PromptComposerStatus>("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (status !== "streaming") return;
    const timer = setTimeout(() => {
      setMessage((previous) => previous + " · Response complete");
      setStatus("idle");
    }, 5000);
    return () => clearTimeout(timer);
  }, [status]);

  function send(draft: PromptComposerDraft) {
    const attachments = draft.files.map((file) => file.name).join(", ");
    setMessage([draft.text, attachments].filter(Boolean).join(" · "));
    setText("");
    setFiles([]);
    setStatus("streaming");
  }

  return (
    <div className="max-w-xl space-y-3">
      <PromptComposer
        appearance={appearance}
        label="Message"
        placeholder="Ask about your order"
        value={text}
        onValueChange={setText}
        files={files}
        onFilesChange={setFiles}
        status={status}
        onSend={send}
        onStop={() => {
          setStatus("idle");
          setMessage((previous) => previous + " · Response stopped");
        }}
      />
      <p role="status" className="text-sm wrap-anywhere">
        {message}
      </p>
    </div>
  );
}

function exampleCode(appearance: PromptComposerAppearance) {
  return `"use client";

import { useEffect, useState } from "react";
import {
  PromptComposer,
  type PromptComposerAppearance,
  type PromptComposerDraft,
  type PromptComposerStatus,
} from "@zentauri-ui/zentauri-components/ui/prompt-composer";

export default function Example() {
  const appearance: PromptComposerAppearance = "${appearance}";
  const [text, setText] = useState("");
  const [files, setFiles] = useState<readonly File[]>([]);
  const [status, setStatus] = useState<PromptComposerStatus>("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (status !== "streaming") return;
    const timer = setTimeout(() => {
      setMessage((previous) => previous + " · Response complete");
      setStatus("idle");
    }, 5000);
    return () => clearTimeout(timer);
  }, [status]);

  function send(draft: PromptComposerDraft) {
    const attachments = draft.files.map((file) => file.name).join(", ");
    setMessage([draft.text, attachments].filter(Boolean).join(" · "));
    setText("");
    setFiles([]);
    setStatus("streaming");
  }

  return (
    <div className="max-w-xl space-y-3">
      <PromptComposer
        appearance={appearance}
        label="Message"
        placeholder="Ask about your order"
        value={text}
        onValueChange={setText}
        files={files}
        onFilesChange={setFiles}
        status={status}
        onSend={send}
        onStop={() => {
          setStatus("idle");
          setMessage((previous) => previous + " · Response stopped");
        }}
      />
      <p role="status" className="text-sm wrap-anywhere">{message}</p>
    </div>
  );
}`;
}

export function PromptComposerDemo() {
  return (
    <AppearanceShowcase
      appearances={promptComposerAppearances}
      initialAppearance="default"
      code={exampleCode}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
