"use client";

import { useId, useState } from "react";
import {
  MentionInput,
  type MentionInputValue,
  mentionInputAppearances,
} from "@zentauri-ui/zentauri-components/ui/mention-input";

import { AppearanceShowcase } from "@/components/preview/appearance-showcase";

const people = [
  { id: "usr_mira", label: "Mira Patel" },
  { id: "usr_mina", label: "Mina Okafor" },
  { id: "usr_sam", label: "Sam Rivera" },
];

async function findPeople(query: string, signal: AbortSignal) {
  await new Promise((resolve) => setTimeout(resolve, 250));
  signal.throwIfAborted();
  return people.filter((person) =>
    person.label.toLowerCase().includes(query.toLowerCase()),
  );
}

function Example({
  appearance,
}: {
  appearance: (typeof mentionInputAppearances)[number];
}) {
  const id = useId();
  const [draft, setDraft] = useState<MentionInputValue>({
    text: "",
    mentions: [],
  });

  return (
    <div className="max-w-xl space-y-2 pb-16">
      <label htmlFor={id} className="text-sm font-medium">
        Order follow-up
      </label>
      <MentionInput
        id={id}
        appearance={appearance}
        placeholder="Ask @Mira about the shipment"
        value={draft}
        onValueChange={setDraft}
        loadOptions={findPeople}
      />
      <p className="text-sm" role="status">
        {draft.mentions.length
          ? "Notify " + draft.mentions.map(({ label }) => label).join(", ")
          : "Type @ to mention a teammate."}
      </p>
    </div>
  );
}

const exampleCode = `"use client";

import { useId, useState } from "react";
import { MentionInput, type MentionInputValue } from "@zentauri-ui/zentauri-components/ui/mention-input";

const people = [
  { id: "usr_mira", label: "Mira Patel" },
  { id: "usr_mina", label: "Mina Okafor" },
  { id: "usr_sam", label: "Sam Rivera" },
];

async function findPeople(query: string, signal: AbortSignal) {
  await new Promise((resolve) => setTimeout(resolve, 250));
  signal.throwIfAborted();
  return people.filter((person) => person.label.toLowerCase().includes(query.toLowerCase()));
}

export default function Example() {
  const appearance = "__APPEARANCE__";
  const id = useId();
  const [draft, setDraft] = useState<MentionInputValue>({ text: "", mentions: [] });

  return (
    <div className="max-w-xl space-y-2 pb-16">
      <label htmlFor={id} className="text-sm font-medium">Order follow-up</label>
      <MentionInput
        id={id}
        appearance={appearance}
        placeholder="Ask @Mira about the shipment"
        value={draft}
        onValueChange={setDraft}
        loadOptions={findPeople}
      />
      <p className="text-sm" role="status">
        {draft.mentions.length
          ? "Notify " + draft.mentions.map(({ label }) => label).join(", ")
          : "Type @ to mention a teammate."}
      </p>
    </div>
  );
}`;

export function MentionInputDemo() {
  return (
    <AppearanceShowcase
      appearances={mentionInputAppearances}
      initialAppearance="default"
      code={(appearance) => exampleCode.replace("__APPEARANCE__", appearance)}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
