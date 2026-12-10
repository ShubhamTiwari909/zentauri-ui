import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useOverflowItems } from ".";

it("reserves trigger space only when needed and keeps source order", () => {
  const items = [
    { id: "first", width: 40 },
    { id: "important", width: 54, priority: 2 },
    { id: "last", width: 28, priority: 3 },
  ];
  const { result, rerender } = renderHook(
    ({ width }) =>
      useOverflowItems({
        items,
        availableWidth: width,
        overflowWidth: 20,
        gap: 4,
      }),
    { initialProps: { width: 130 } },
  );
  expect(result.current.visible).toEqual(items);
  rerender({ width: 110 });
  expect(result.current.visible.map((item) => item.id)).toEqual([
    "important",
    "last",
  ]);
  expect(result.current.overflow.map((item) => item.id)).toEqual(["first"]);
});
