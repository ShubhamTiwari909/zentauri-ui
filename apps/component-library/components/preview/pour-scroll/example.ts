export const example = `"use client";

import { useRef } from "react";
import { PourScroll } from "@zentauri-ui/zentauri-components/ui/pour-scroll";

export default function Demo() {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative">
      <PourScroll scrollRef={scrollRef}>
        {(progress) => (
          <span className="rounded bg-black/70 px-3 text-2xl font-bold text-white">
            {Math.round(progress * 100)}%
          </span>
        )}
      </PourScroll>
      <div
        ref={scrollRef}
        tabIndex={0}
        role="region"
        aria-label="Scroll to change the preview"
        className="absolute inset-0 overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <div className="h-[250%]" />
      </div>
    </div>
  );
}`;
