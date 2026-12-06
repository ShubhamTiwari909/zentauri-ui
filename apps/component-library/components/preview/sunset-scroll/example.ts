export const example = `"use client";

import { useRef } from "react";
import { SunsetScroll } from "@zentauri-ui/zentauri-components/ui/sunset-scroll";

export default function Demo() {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative">
      <SunsetScroll scrollRef={scrollRef}>
        {(progress) => (
          <span className="font-serif text-3xl italic">
            {progress < 0.52 ? "Afterglow" : "Nightfall"}
          </span>
        )}
      </SunsetScroll>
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
