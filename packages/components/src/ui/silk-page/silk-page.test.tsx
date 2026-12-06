import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";
import { SilkPage } from "./index";

describe("SilkPage", () => {
  it("supports keyboard movement and recenters with Home", () => {
    vi.useFakeTimers();
    try {
      render(
        <StrictMode>
          <SilkPage point={{ x: 55, y: 45 }}>Silk</SilkPage>
        </StrictMode>,
      );
      const surface = screen.getByRole("group", { name: "Silk surface" });
      fireEvent.keyDown(surface, { key: "ArrowRight" });
      act(() => vi.advanceTimersByTime(32));
      expect(surface.style.getPropertyValue("--motion-x")).toBe("65%");
      fireEvent.keyDown(surface, { key: "Home" });
      act(() => vi.advanceTimersByTime(32));
      expect(surface.style.getPropertyValue("--motion-x")).toBe("50%");
    } finally {
      vi.useRealTimers();
    }
  });
});
