export const example = `"use client";

import { useRef } from "react";
import { LiquidGlass } from "@zentauri-ui/zentauri-components/ui/liquid-glass";

export default function Demo() {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative">
      <LiquidGlass
        scrollRef={scrollRef}
        backdrop={<span className="text-5xl font-black">Color in motion.</span>}
      >
        <span className="text-sm font-bold tracking-widest">LIQUID GLASS</span>
      </LiquidGlass>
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
