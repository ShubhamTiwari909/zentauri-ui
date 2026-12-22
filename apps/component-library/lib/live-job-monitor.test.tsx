import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import LiveJobMonitor from "../../../packages/components/cli/recipes/live-job-monitor";
import { getSiteSearchEntries } from "./site-search-entries";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("runs a local failure and retries with a fresh log", () => {
  vi.useFakeTimers();
  render(<LiveJobMonitor />);
  fireEvent.click(screen.getByText("Simulate failure"));
  expect(screen.getByText("Run job")).toBeDisabled();
  act(() => vi.advanceTimersByTime(1200));
  expect(screen.getByText("Run 1 · Indexing catalog")).toBeVisible();
  act(() => vi.advanceTimersByTime(600));
  expect(screen.getByText("Run 1 · Indexing failed")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Retry Index/ }));
  expect(screen.queryByText(/Index write timed out/)).toBeNull();
  act(() => vi.advanceTimersByTime(1800));
  expect(screen.getByText("Run 2 · Index ready")).toBeVisible();
  expect(screen.getByText("Run job")).toBeEnabled();
  expect(getSiteSearchEntries()).toContainEqual(
    expect.objectContaining({ href: "/preview/recipes/live-job-monitor" }),
  );
});

it("closes failed streams and ignores old events after retry", () => {
  const streams: Stream[] = [];
  class Stream extends EventTarget {
    close = vi.fn();
    onerror?: () => void;
    constructor(public url: URL) {
      super();
      streams.push(this);
    }
    emit(data: string) {
      this.dispatchEvent(new MessageEvent("job", { data }));
    }
  }
  vi.stubGlobal("EventSource", Stream);
  render(<LiveJobMonitor endpoint="/events" />);
  fireEvent.click(screen.getByText("Run job"));
  act(() => streams[0]!.onerror?.());
  expect(streams[0]!.close).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: /Retry Index/ }));
  expect(streams[1]!.url.searchParams.get("run")).toBe("2");
  act(() => streams[0]!.emit("succeeded"));
  expect(screen.getByText("Run 2 · Waiting for worker")).toBeVisible();
  act(() => streams[1]!.emit("succeeded"));
  expect(screen.getByText("Run 2 · Index ready")).toBeVisible();
  expect(streams[1]!.close).toHaveBeenCalledOnce();
});
