"use client";

import { useId, useState } from "react";
import { AutoHeightCollapse } from "@zentauri-ui/zentauri-components/animations/auto-height-collapse";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

export default function AutoHeightExample() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState(1);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          aria-controls={id}
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? "Hide details" : "Show details"}
        </Button>
        <Button
          size="sm"
          appearance="outline"
          disabled={!open}
          onClick={() => setLines((current) => current + 1)}
        >
          Append detail
        </Button>
      </div>
      <AutoHeightCollapse id={id} open={open}>
        <ol className="list-decimal space-y-2 rounded-lg border border-current/25 p-4 ps-8 text-sm">
          {Array.from({ length: lines }, (_, index) => (
            <li key={index}>Tool detail {index + 1}</li>
          ))}
        </ol>
      </AutoHeightCollapse>
    </div>
  );
}
