"use client";

import { useRef } from "react";
import { usePanZoom } from "@zentauri-ui/zentauri-components/hooks/usePanZoom";

const content = { width: 248, height: 102 };

export default function PanZoomDemo() {
  const viewport = useRef<HTMLDivElement>(null);
  const { transform, zoomBy, panBy, reset, fit } = usePanZoom({ maxScale: 4 });
  return (
    <div className="grid gap-3 text-sm">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => zoomBy(1.25)}>
          Zoom in
        </button>
        <button type="button" onClick={() => zoomBy(0.8)}>
          Zoom out
        </button>
        <button
          type="button"
          onClick={() => {
            if (viewport.current)
              fit(content, viewport.current.getBoundingClientRect(), 12);
          }}
        >
          Fit map
        </button>
        <button type="button" onClick={reset}>
          Reset
        </button>
      </div>
      <div
        ref={viewport}
        role="region"
        tabIndex={0}
        aria-label="Map viewport. Arrow keys pan the map."
        className="h-48 max-w-sm overflow-hidden rounded-lg border border-current/20"
        onKeyDown={(event) => {
          const offsets: Record<string, [number, number]> = {
            ArrowLeft: [16, 0],
            ArrowRight: [-16, 0],
            ArrowUp: [0, 16],
            ArrowDown: [0, -16],
          };
          const offset = offsets[event.key];
          if (!offset) return;
          event.preventDefault();
          panBy({ x: offset[0], y: offset[1] });
        }}
      >
        <div
          className="grid w-[248px] grid-cols-3 gap-3 p-2"
          style={{
            transformOrigin: "top left",
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          }}
        >
          {["Source", "Build", "Deploy", "Monitor", "Logs", "Alerts"].map(
            (label) => (
              <span
                key={label}
                className="rounded bg-sky-500/15 py-2 text-center"
              >
                {label}
              </span>
            ),
          )}
        </div>
      </div>
      <p role="status">{Math.round(transform.scale * 100)}% zoom</p>
    </div>
  );
}
