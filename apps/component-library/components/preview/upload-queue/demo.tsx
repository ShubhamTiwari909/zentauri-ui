"use client";
import { useRef, useState } from "react";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import { UploadQueue } from "@zentauri-ui/zentauri-components/ui/upload-queue";

export function UploadQueueDemo() {
  const failNext = useRef(false);
  const [armed, setArmed] = useState(false);
  return (
    <div className="space-y-4">
      <Button
        size="sm"
        appearance="outline"
        aria-pressed={armed}
        onClick={() => {
          failNext.current = !armed;
          setArmed(!armed);
        }}
      >
        {armed ? "Failure armed · undo" : "Fail next transfer"}
      </Button>
      <UploadQueue
        accept="image/*,.pdf,.txt"
        maxFileSize={5000000}
        concurrency={2}
        upload={async (_file, { signal, onProgress }) => {
          const fail = failNext.current;
          failNext.current = false;
          setArmed(false);
          for (let i = 1; i <= 20; i++) {
            await new Promise((resolve) => setTimeout(resolve, 250));
            signal.throwIfAborted();
            if (fail && i === 8)
              throw new Error("Simulated interruption. Retry to start again.");
            onProgress(i * 5);
          }
        }}
      />
    </div>
  );
}
