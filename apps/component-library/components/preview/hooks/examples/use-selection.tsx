"use client";

import { useSelection } from "@zentauri-ui/zentauri-components/hooks/useSelection";

const ids = ["Build", "Review", "Deploy", "Verify"];

export default function SelectionDemo() {
  const selection = useSelection({ ids });
  return (
    <div className="grid gap-2 text-sm">
      <button
        type="button"
        className="w-fit rounded border border-current/20 px-2 py-1"
        onClick={selection.toggleAll}
      >
        {selection.allSelected ? "Clear visible selection" : "Select all"}
      </button>
      <ul className="space-y-1">
        {ids.map((id) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={selection.isSelected(id)}
              className="rounded px-2 py-1 aria-pressed:bg-sky-500/20"
              onClick={(event) => selection.toggle(id, event.shiftKey)}
            >
              {id}
            </button>
          </li>
        ))}
      </ul>
      <p role="status">
        {selection.selectedIds.length} selected. Shift-click to extend the
        range.
      </p>
    </div>
  );
}
