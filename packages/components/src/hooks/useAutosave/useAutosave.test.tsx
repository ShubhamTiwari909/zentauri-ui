import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAutosave } from ".";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

async function advance() {
  await act(async () => vi.advanceTimersByTimeAsync(100));
}

it("debounces consecutive edits and serializes saves so newer edits persist last", async () => {
  const resolves: (() => void)[] = [];
  const save = vi.fn<(value: string, signal: AbortSignal) => Promise<void>>(
    () => new Promise<void>((resolve) => resolves.push(resolve)),
  );
  const { result, rerender } = renderHook(
    ({ value }) => useAutosave(value, { save, delay: 100 }),
    { initialProps: { value: "draft" } },
  );
  expect(result.current.status).toBe("idle");
  rerender({ value: "first" });
  rerender({ value: "latest" });
  expect(result.current.status).toBe("dirty");
  await advance();
  expect(save.mock.calls.map(([value]) => value)).toEqual(["latest"]);
  expect(result.current.status).toBe("saving");
  rerender({ value: "newer" });
  await advance();
  expect(save).toHaveBeenCalledTimes(1);
  await act(async () => resolves[0]?.());
  await advance();
  expect(save.mock.calls.map(([value]) => value)).toEqual(["latest", "newer"]);
  await act(async () => resolves[1]?.());
  expect(result.current).toMatchObject({ status: "saved", isDirty: false });
});

it("keeps failed drafts available to retry", async () => {
  const error = new Error("Save failed");
  const save = vi
    .fn()
    .mockRejectedValueOnce(error)
    .mockResolvedValue(undefined);
  const { result, rerender } = renderHook(
    ({ value }) => useAutosave(value, { save, delay: 100 }),
    { initialProps: { value: "" } },
  );
  rerender({ value: "Keep this draft" });
  await advance();
  expect(result.current).toMatchObject({
    status: "failed",
    error,
    isDirty: true,
  });
  await advance();
  expect(save).toHaveBeenCalledTimes(1);
  act(() => result.current.retry());
  await advance();
  expect(result.current.status).toBe("saved");
});
