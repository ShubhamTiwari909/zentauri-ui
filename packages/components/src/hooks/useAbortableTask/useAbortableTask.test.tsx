import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useAbortableTask } from ".";

it("discards a late result after another task supersedes it", async () => {
  const resolvers: ((value: string) => void)[] = [];
  const task = vi.fn<(signal: AbortSignal, query: string) => Promise<string>>(
    () => new Promise<string>((resolve) => resolvers.push(resolve)),
  );
  const { result } = renderHook(() => useAbortableTask(task));

  act(() => {
    void result.current.run("old");
  });
  act(() => {
    void result.current.run("new");
  });
  expect(task.mock.calls[0]?.[0].aborted).toBe(true);
  await act(async () => resolvers[1]?.("new result"));
  await act(async () => resolvers[0]?.("stale result"));
  expect(result.current).toMatchObject({
    status: "success",
    data: "new result",
  });
});

it("retries the last arguments and exposes failure and explicit cancellation", async () => {
  const failure = new Error("Temporary failure");
  let resolve: (() => void) | undefined;
  const task = vi
    .fn<(signal: AbortSignal, query: string) => Promise<void>>(
      () =>
        new Promise<void>((done) => {
          resolve = done;
        }),
    )
    .mockRejectedValueOnce(failure);
  const { result } = renderHook(() => useAbortableTask(task));

  await act(async () => {
    await result.current.run("preview");
  });
  expect(result.current).toMatchObject({ status: "error", error: failure });
  act(() => {
    void result.current.retry();
  });
  expect(task.mock.calls[1]?.[1]).toBe("preview");
  expect(result.current.status).toBe("pending");
  act(() => result.current.cancel());
  expect(task.mock.calls[1]?.[0].aborted).toBe(true);
  await act(async () => resolve?.());
  expect(result.current.status).toBe("cancelled");
});
