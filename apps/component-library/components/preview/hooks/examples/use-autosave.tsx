"use client";

import { useRef, useState } from "react";
import { useAutosave } from "@zentauri-ui/zentauri-components/hooks/useAutosave";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

export default function AutosaveExample() {
  const [draft, setDraft] = useState("Review the new order queue");
  const [savedDraft, setSavedDraft] = useState(draft);
  const failNext = useRef(false);
  const autosave = useAutosave(draft, {
    delay: 600,
    async save(value, signal) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      signal.throwIfAborted();
      if (failNext.current) {
        failNext.current = false;
        throw new Error("Could not save this draft.");
      }
      setSavedDraft(value);
    },
  });

  return (
    <div className="space-y-3">
      <label className="block text-sm">
        Draft
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="mt-2 block w-full rounded-md border border-current/50 bg-transparent p-2"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          appearance="outline"
          onClick={() => {
            failNext.current = true;
            setDraft((value) => value + "!");
          }}
        >
          Simulate failed save
        </Button>
        {autosave.status === "failed" && (
          <Button size="sm" onClick={autosave.retry}>
            Retry save
          </Button>
        )}
      </div>
      <p role="status">{autosave.status}</p>
      <p className="text-sm wrap-anywhere">Last saved: {savedDraft}</p>
    </div>
  );
}
