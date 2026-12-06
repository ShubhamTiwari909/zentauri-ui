import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PondRipple } from "./index";

describe("PondRipple", () => {
  it("places three rings at a touch interaction or at the keyboard control's center", () => {
    const { container } = render(<PondRipple>Still water</PondRipple>);
    const surface = screen.getByText("Still water");
    vi.spyOn(surface, "getBoundingClientRect").mockReturnValue(
      new DOMRect(10, 10, 100, 100),
    );
    fireEvent.pointerDown(surface, {
      pointerType: "touch",
      clientX: 30,
      clientY: 90,
    });
    const rings = container.querySelector('[data-slot="rings"]');
    expect(rings?.children).toHaveLength(3);
    expect(rings).toHaveStyle({ left: "20%", top: "80%" });
    fireEvent.click(screen.getByRole("button", { name: "Make a ripple" }));
    expect(rings).toHaveStyle({ left: "50%", top: "50%" });
  });
});
