import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FlashlightMode } from "./index";

describe("FlashlightMode", () => {
  it("moves the reveal on touch and keeps scene controls usable", () => {
    vi.useFakeTimers();
    try {
      const click = vi.fn();
      render(
        <FlashlightMode>
          <button onClick={click}>Reveal details</button>
        </FlashlightMode>,
      );
      const scene = screen.getByRole("group", { name: "Flashlight" });
      vi.spyOn(scene, "getBoundingClientRect").mockReturnValue(
        new DOMRect(10, 10, 200, 100),
      );
      fireEvent.pointerDown(scene, {
        pointerType: "touch",
        clientX: 160,
        clientY: 35,
      });
      act(() => vi.advanceTimersByTime(32));
      expect(scene.style.getPropertyValue("--motion-x")).toBe("75%");
      expect(scene.style.getPropertyValue("--motion-y")).toBe("25%");
      fireEvent.click(screen.getByRole("button", { name: "Reveal details" }));
      expect(click).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });
});
