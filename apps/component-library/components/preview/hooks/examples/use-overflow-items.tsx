"use client";

import { useState } from "react";
import { useOverflowItems } from "@zentauri-ui/zentauri-components/hooks/useOverflowItems";

const crumbs = [
  { id: "Projects", width: 70, priority: 1 },
  { id: "Documentation", width: 125 },
  { id: "Components", width: 108 },
  { id: "Toolbar", width: 70, priority: 2 },
];

export default function OverflowItemsDemo() {
  const [width, setWidth] = useState(310);
  const { visible, overflow } = useOverflowItems({
    items: crumbs,
    availableWidth: width,
    overflowWidth: 65,
    gap: 8,
  });
  const hidden = new Set(overflow.map(({ id }) => id));
  const firstHidden = overflow[0]?.id;
  return (
    <div className="space-y-3 text-sm">
      <label className="grid max-w-sm gap-1">
        Breadcrumb width ({width}px)
        <input
          type="range"
          min={140}
          max={420}
          value={width}
          onChange={(event) => setWidth(event.target.valueAsNumber)}
        />
      </label>
      <nav aria-label="Project breadcrumb">
        <ol className="flex items-center gap-2">
          {crumbs.map(({ id }) => {
            if (id === firstHidden)
              return (
                <li key={id}>
                  <details>
                    <summary className="cursor-pointer">More</summary>
                    <ul>
                      {overflow.map((item) => (
                        <li
                          key={item.id}
                          aria-current={
                            item.id === "Toolbar" ? "page" : undefined
                          }
                        >
                          {item.id}
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              );
            if (hidden.has(id)) return null;
            return (
              <li key={id} aria-current={id === "Toolbar" ? "page" : undefined}>
                {id}
              </li>
            );
          })}
        </ol>
      </nav>
      <p role="status">{visible.length} breadcrumb segments fit.</p>
    </div>
  );
}
