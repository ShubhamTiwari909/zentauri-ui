import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useQueryState } from ".";

it("synchronizes instances and observes popstate while preserving unrelated URL fields", () => {
  window.history.replaceState({ route: "orders" }, "", "/?untouched=1#anchor");
  const { result } = renderHook(() => [
    useQueryState("filter"),
    useQueryState("filter"),
  ]);
  act(() => result.current[0]![1]("paid"));
  expect(result.current[1]![0]).toBe("paid");
  expect(window.location.search).toBe("?untouched=1&filter=paid");
  expect(window.location.hash).toBe("#anchor");
  expect(window.history.state).toEqual({ route: "orders" });
  act(() => {
    window.history.replaceState(null, "", "/?untouched=1&filter=open");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(result.current[0]![0]).toBe("open");
  act(() => result.current[0]![1](null));
  expect(window.location.search).toBe("?untouched=1");
  window.history.replaceState(null, "", "/");
});
