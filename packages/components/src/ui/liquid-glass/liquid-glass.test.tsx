import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LiquidGlass } from "./index";

describe("LiquidGlass", () => {
  it("layers arbitrary content over artwork using a clamped progress value", () => {
    const { container } = render(
      <LiquidGlass progress={-1} backdrop={<span>Artwork</span>}>
        <button>Continue</button>
      </LiquidGlass>,
    );
    expect(container.firstElementChild).toHaveStyle("--motion-progress: 0");
    expect(screen.getByText("Artwork").parentElement).toHaveAttribute(
      "data-slot",
      "backdrop",
    );
    expect(
      screen.getByRole("button", { name: "Continue" }).parentElement,
    ).toHaveAttribute("data-slot", "surface");
  });
});
