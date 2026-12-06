import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { StoryViewer } from "./index";

const items = [
  { id: "one", label: "First", content: "Trail", durationMs: 500 },
  { id: "two", label: "Second", content: "Summit", durationMs: 500 },
];

afterEach(() => vi.useRealTimers());

it("preserves elapsed time when paused, completes once, and replays", () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "performance"] });
  const onComplete = vi.fn();
  render(<StoryViewer items={items} onComplete={onComplete} />);

  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  act(() => vi.advanceTimersByTime(250));
  fireEvent.click(screen.getByRole("button", { name: "Pause" }));
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.getByText("Trail")).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  act(() => vi.advanceTimersByTime(250));
  expect(screen.getByText("Summit")).toBeVisible();
  act(() => vi.advanceTimersByTime(1500));
  expect(onComplete).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Replay" }));
  expect(screen.getByText("Trail")).toBeVisible();
  expect(screen.getByRole("button", { name: "Pause" })).toBeVisible();
});

it("keeps the navigation controls mounted after advancing", () => {
  render(<StoryViewer items={items} />);
  const position = screen.getByText("1 / 2 · First");
  const next = screen.getByRole("button", { name: "Next" });
  fireEvent.click(next);
  expect(screen.getByRole("button", { name: "Next" })).toBe(next);
  expect(next).toBeDisabled();
  expect(screen.getByText("2 / 2 · Second")).toBe(position);
  expect(screen.getByText("Summit")).toBeVisible();
});

it("restarts timing when the current item's duration changes", () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "performance"] });
  const { rerender } = render(<StoryViewer items={items} />);
  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  act(() => vi.advanceTimersByTime(350));
  rerender(
    <StoryViewer items={items.map((item) => ({ ...item, durationMs: 100 }))} />,
  );
  act(() => vi.advanceTimersByTime(99));
  expect(screen.getByText("Trail")).toBeVisible();
  act(() => vi.advanceTimersByTime(1));
  expect(screen.getByText("Summit")).toBeVisible();
});
