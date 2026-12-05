"use client";

import { useState } from "react";
import { useScrollAnchor } from "@zentauri-ui/zentauri-components/hooks/useScrollAnchor";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

export default function ScrollAnchorExample() {
  const [count, setCount] = useState(8);
  const anchor = useScrollAnchor({ changeKey: count });

  return (
    <div className="space-y-3">
      <div
        ref={anchor.viewportRef}
        onScroll={anchor.onScroll}
        role="log"
        aria-label="Build log"
        tabIndex={0}
        className="h-36 overflow-auto rounded-lg border border-current/25"
      >
        <ol ref={anchor.contentRef} className="space-y-3 p-3 text-sm">
          {Array.from({ length: count }, (_, index) => (
            <li key={index}>Step {index + 1} completed</li>
          ))}
        </ol>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setCount((current) => current + 1)}>
          Append entry
        </Button>
        {!anchor.isAtBottom && (
          <Button
            size="sm"
            appearance="outline"
            onClick={anchor.scrollToBottom}
          >
            Jump to latest
          </Button>
        )}
      </div>
    </div>
  );
}
