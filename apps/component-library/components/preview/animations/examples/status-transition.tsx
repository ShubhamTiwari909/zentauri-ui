"use client";

import { useState } from "react";
import { StatusTransition } from "@zentauri-ui/zentauri-components/animations/status-transition";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

const statuses = {
  pending: "Saving draft",
  success: "Draft saved",
  error: "Save failed",
};

export default function StatusTransitionExample() {
  const [status, setStatus] = useState<keyof typeof statuses>("pending");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          appearance="outline"
          onClick={() => setStatus("pending")}
        >
          Pending
        </Button>
        <Button
          size="sm"
          appearance="outline"
          onClick={() => setStatus("success")}
        >
          Success
        </Button>
        <Button
          size="sm"
          appearance="outline"
          onClick={() => setStatus("error")}
        >
          Error
        </Button>
      </div>
      <StatusTransition
        status={status}
        label={statuses[status]}
        className="w-fit rounded-md border border-current/30 px-3 py-2 text-sm"
      />
    </div>
  );
}
