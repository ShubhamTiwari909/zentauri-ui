import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useEventSource } from ".";

class FakeEventSource extends EventTarget {
  static CLOSED = 2;
  static sources: FakeEventSource[] = [];
  readyState = 0;

  constructor(
    readonly url: string,
    readonly options: EventSourceInit,
  ) {
    super();
    FakeEventSource.sources.push(this);
  }

  close() {
    this.readyState = FakeEventSource.CLOSED;
  }
}

beforeEach(() => {
  FakeEventSource.sources = [];
  vi.stubGlobal("EventSource", FakeEventSource);
});
afterEach(() => vi.unstubAllGlobals());

it("parses named events and follows browser reconnection state", () => {
  const { result, unmount } = renderHook(() =>
    useEventSource("/events", {
      event: "progress",
      withCredentials: true,
      parse: (data) => Number(data),
    }),
  );
  const source = FakeEventSource.sources[0]!;
  expect(source.options.withCredentials).toBe(true);
  expect(result.current.status).toBe("connecting");
  act(() => {
    source.dispatchEvent(new Event("open"));
  });
  expect(result.current.status).toBe("open");
  act(() => {
    source.dispatchEvent(new MessageEvent("progress", { data: "25" }));
  });
  expect(result.current.data).toBe(25);
  act(() => {
    source.dispatchEvent(new Event("error"));
  });
  expect(result.current).toMatchObject({ status: "reconnecting", data: 25 });
  unmount();
  expect(source.readyState).toBe(FakeEventSource.CLOSED);
});

it("closes replaced streams and clears their data", () => {
  const { result, rerender } = renderHook(({ url }) => useEventSource(url), {
    initialProps: { url: "/old" as string | null },
  });
  const previous = FakeEventSource.sources[0]!;
  act(() => {
    previous.dispatchEvent(new MessageEvent("message", { data: "old" }));
  });
  expect(result.current.data).toBe("old");
  rerender({ url: "/new" });
  expect(previous.readyState).toBe(FakeEventSource.CLOSED);
  expect(result.current).toMatchObject({
    status: "connecting",
    data: undefined,
  });
  rerender({ url: null });
  expect(result.current.status).toBe("idle");
});
