import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ColorPicker, colorPickerAppearances } from ".";

describe("ColorPicker", () => {
  it("exposes 26 appearances and only reports complete hex colors", () => {
    expect(colorPickerAppearances).toHaveLength(26);
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        label="Accent color"
        defaultValue="#2563eb"
        onValueChange={onValueChange}
      />,
    );
    const field = screen.getByRole("textbox", { name: "Accent color" });
    fireEvent.change(field, { target: { value: "#be" } });
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: "Escape" });
    expect(field).toHaveValue("#2563eb");
    fireEvent.change(field, { target: { value: "#BE123C" } });
    expect(field).toHaveValue("#be123c");
    expect(onValueChange).toHaveBeenCalledWith("#be123c");
  });

  it("changes the shared value from a swatch", () => {
    render(
      <ColorPicker
        label="Accent color"
        swatches={["#7c3aed", "#7C3AED", "invalid"]}
      />,
    );
    const swatch = screen.getByRole("button", { name: "Use #7c3aed" });
    fireEvent.click(swatch);
    expect(swatch).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("textbox", { name: "Accent color" })).toHaveValue(
      "#7c3aed",
    );
    expect(screen.getByLabelText("Choose a color")).toHaveValue("#7c3aed");
  });
});
