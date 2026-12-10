import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { usePanZoom } from ".";

it("zooms around an origin and fits content with padding", () => {
  const { result } = renderHook(() => usePanZoom({ maxScale: 2 }));
  act(() => result.current.zoomBy(3, { x: 80, y: 40 }));
  expect(result.current.transform).toEqual({ x: -80, y: -40, scale: 2 });
  act(() =>
    result.current.fit(
      { width: 200, height: 100 },
      { width: 100, height: 100 },
      10,
    ),
  );
  expect(result.current.transform).toEqual({ x: 10, y: 30, scale: 0.4 });
  act(() => result.current.reset());
  expect(result.current.transform).toEqual({ x: 0, y: 0, scale: 1 });
});
