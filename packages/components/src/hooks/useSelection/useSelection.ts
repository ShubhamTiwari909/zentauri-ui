"use client";

import { useMemo, useRef } from "react";
import { useControllableState } from "../useControllableState";

export type UseSelectionOptions = {
  /** Selectable IDs in their displayed order. Hidden selections remain selected. */
  ids: readonly string[];
  selectedIds?: readonly string[];
  defaultSelectedIds?: readonly string[];
  onSelectionChange?: (ids: readonly string[]) => void;
};

const emptyIds: readonly string[] = [];

export function useSelection({
  ids,
  selectedIds,
  defaultSelectedIds = emptyIds,
  onSelectionChange,
}: UseSelectionOptions) {
  const [value, setValue] = useControllableState<readonly string[]>({
    value: selectedIds,
    defaultValue: defaultSelectedIds,
    onChange: onSelectionChange,
  });
  const selected = useMemo(() => new Set(value), [value]);
  const stableSelectedIds = useMemo(() => [...selected], [selected]);
  const ordered = useMemo(() => [...new Set(ids)], [ids]);
  const anchor = useRef<string | null>(null);
  const visibleCount = ordered.filter((id) => selected.has(id)).length;
  const allSelected = ordered.length > 0 && visibleCount === ordered.length;

  function toggle(id: string, extend = false) {
    const index = ordered.indexOf(id);
    if (index < 0) return;

    const anchorIndex =
      anchor.current === null ? -1 : ordered.indexOf(anchor.current);
    if (extend && anchorIndex >= 0) {
      const range = ordered.slice(
        Math.min(index, anchorIndex),
        Math.max(index, anchorIndex) + 1,
      );
      setValue((previous) => [...new Set([...previous, ...range])]);
      return;
    }

    anchor.current = id;
    setValue((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  }

  function toggleAll() {
    const visible = new Set(ordered);
    if (!visible.size) return;
    anchor.current = null;
    setValue((previous) => {
      const current = new Set(previous);
      return ordered.every((id) => current.has(id))
        ? previous.filter((id) => !visible.has(id))
        : [...new Set([...current, ...ordered])];
    });
  }

  function clear() {
    anchor.current = null;
    setValue((previous) => (previous.length ? emptyIds : previous));
  }

  return {
    selectedIds: stableSelectedIds,
    isSelected: (id: string) => selected.has(id),
    allSelected,
    isIndeterminate: visibleCount > 0 && !allSelected,
    toggle,
    toggleAll,
    clear,
  };
}
