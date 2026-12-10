"use client";

import { useMemo } from "react";

export type OverflowItem = {
  id: string;
  width: number;
  /** Higher values are considered first. A smaller action can still fit when a wider one overflows. */
  priority?: number;
};

export type OverflowItemsOptions<T extends OverflowItem> = {
  items: readonly T[];
  availableWidth: number;
  overflowWidth: number;
  gap?: number;
};

/** Partitions measured items while retaining source order in both results. */
export function useOverflowItems<T extends OverflowItem>({
  items,
  availableWidth,
  overflowWidth,
  gap = 0,
}: OverflowItemsOptions<T>) {
  return useMemo(() => {
    const fullWidth =
      items.reduce((total, item) => total + item.width, 0) +
      Math.max(0, items.length - 1) * gap;
    if (fullWidth <= availableWidth)
      return { visible: items, overflow: [] as T[] };

    const keep = new Set<string>();
    let remaining = availableWidth - overflowWidth;
    const preferred = [...items].sort(
      (a, b) => (b.priority ?? 0) - (a.priority ?? 0),
    );
    for (const item of preferred) {
      const space = item.width + gap;
      if (space > remaining) continue;
      keep.add(item.id);
      remaining -= space;
    }

    return {
      visible: items.filter((item) => keep.has(item.id)),
      overflow: items.filter((item) => !keep.has(item.id)),
    };
  }, [availableWidth, gap, items, overflowWidth]);
}
