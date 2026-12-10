import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useSelection } from ".";

it("extends a range and leaves hidden IDs selected when clearing a page", () => {
  const { result } = renderHook(() =>
    useSelection({ ids: ["a", "b", "c"], defaultSelectedIds: ["hidden"] }),
  );
  act(() => result.current.toggle("a"));
  expect(result.current.isIndeterminate).toBe(true);
  act(() => result.current.toggle("c", true));
  expect(result.current.selectedIds).toEqual(["hidden", "a", "b", "c"]);
  expect(result.current.allSelected).toBe(true);
  act(() => result.current.toggleAll());
  expect(result.current.selectedIds).toEqual(["hidden"]);
});

it("requests changes without replacing a controlled selection", () => {
  const onSelectionChange = vi.fn();
  const { result } = renderHook(() =>
    useSelection({ ids: ["a"], selectedIds: [], onSelectionChange }),
  );
  act(() => result.current.toggle("a"));
  expect(onSelectionChange).toHaveBeenCalledWith(["a"]);
  expect(result.current.isSelected("a")).toBe(false);
});
