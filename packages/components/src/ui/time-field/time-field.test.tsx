import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TimeField, timeFieldAppearances } from ".";

describe("TimeField", () => {
  it("exposes 26 appearances and uses native form values and constraints", () => {
    expect(timeFieldAppearances).toHaveLength(26);
    const onValueChange = vi.fn();
    render(
      <form aria-label="Booking">
        <TimeField
          label="Pickup time"
          name="pickup"
          defaultValue="09:30"
          min="09:00"
          max="17:00"
          step={900}
          required
          onValueChange={onValueChange}
        />
      </form>,
    );
    const field = screen.getByLabelText("Pickup time") as HTMLInputElement;
    expect(field).toHaveAttribute("step", "900");
    expect(field).toHaveValue("09:30");
    fireEvent.change(field, { target: { value: "10:15" } });
    expect(onValueChange).toHaveBeenCalledWith("10:15");
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Booking" });
    expect(new FormData(form).get("pickup")).toBe("10:15");
    fireEvent.change(field, { target: { value: "08:30" } });
    expect(field.validity.rangeUnderflow).toBe(true);
    fireEvent.change(field, { target: { value: "17:30" } });
    expect(field.validity.rangeOverflow).toBe(true);
  });
});
