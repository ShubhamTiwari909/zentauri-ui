import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PourScroll } from "./index";

describe("PourScroll", () => {
  it("uses normalized scroll position and lets progress override it", () => {
    const track = document.createElement("div");
    Object.defineProperties(track, {
      scrollHeight: { value: 400 },
      clientHeight: { value: 100 },
    });
    track.scrollTop = 60;
    const scrollRef = { current: track };
    const report = vi.fn();
    const label = (value: number) => Math.round(value * 100) + "% full";
    const { rerender, unmount } = render(
      <PourScroll scrollRef={scrollRef} onProgressChange={report}>
        {label}
      </PourScroll>,
    );
    expect(screen.getByText("20% full")).toBeInTheDocument();
    vi.useFakeTimers();
    try {
      track.scrollTop = 240;
      fireEvent.scroll(track);
      act(() => vi.advanceTimersByTime(32));
      expect(report).toHaveBeenLastCalledWith(0.8);
      expect(screen.getByText("80% full")).toBeInTheDocument();
      rerender(
        <PourScroll progress={2} scrollRef={scrollRef}>
          {label}
        </PourScroll>,
      );
      expect(screen.getByText("100% full")).toBeInTheDocument();
      unmount();
      fireEvent.scroll(track);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
