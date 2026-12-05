"use client";

import { useRef } from "react";
import { useAbortableTask } from "@zentauri-ui/zentauri-components/hooks/useAbortableTask";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

export default function AbortableTaskExample() {
  const failNext = useRef(false);
  const task = useAbortableTask(async (signal, title: string) => {
    const fail = failNext.current;
    failNext.current = false;
    await new Promise<void>((resolve, reject) => {
      const finish = () => {
        signal.removeEventListener("abort", abort);
        resolve();
      };
      const timer = setTimeout(finish, 850);
      function abort() {
        clearTimeout(timer);
        reject(signal.reason);
      }
      signal.addEventListener("abort", abort, { once: true });
    });
    if (fail) throw new Error("Preview unavailable. Try again.");
    return title + " is ready.";
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => void task.run("Invoice preview")}>
          Start preview
        </Button>
        <Button
          size="sm"
          appearance="outline"
          onClick={() => {
            failNext.current = true;
            void task.run("Invoice preview");
          }}
        >
          Simulate failure
        </Button>
        {task.status === "pending" && (
          <Button size="sm" appearance="outline" onClick={task.cancel}>
            Cancel
          </Button>
        )}
        {(task.status === "error" || task.status === "cancelled") && (
          <Button
            size="sm"
            appearance="outline"
            onClick={() => void task.retry()}
          >
            Retry
          </Button>
        )}
      </div>
      <p role="status">
        {task.status === "success"
          ? task.data
          : task.error instanceof Error
            ? task.error.message
            : task.status}
      </p>
    </div>
  );
}
