import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { NumberField } from "./index";

describe("NumberField", () => {
  it("steps with buttons and keys and stops at both bounds", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <NumberField
        label="Quantity"
        min={1}
        max={6}
        step={2}
        defaultValue={3}
        onValueChange={onValueChange}
      />,
    );

    const field = screen.getByRole("spinbutton", { name: "Quantity" });
    const increase = screen.getByRole("button", { name: "Increase quantity" });
    const decrease = screen.getByRole("button", { name: "Decrease quantity" });
    expect(field).toHaveAttribute("aria-valuemin", "1");
    expect(field).toHaveAttribute("aria-valuemax", "6");

    await user.click(increase);
    expect(field).toHaveValue("5");
    expect(field).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(field).toHaveValue("6");
    expect(increase).toBeDisabled();
    await user.keyboard("{ArrowUp}");
    expect(onValueChange.mock.calls).toEqual([[5], [6]]);
    await user.keyboard("{Home}");
    expect(field).toHaveValue("1");
    expect(decrease).toBeDisabled();
    await user.keyboard("{End}{ArrowDown}");
    expect(field).toHaveValue("4");
  });

  it("uses clean decimal steps and honors externally controlled values", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(
      <NumberField
        label="Weight"
        value={0.1}
        step={0.2}
        onValueChange={onValueChange}
      />,
    );
    const field = screen.getByRole("spinbutton", { name: "Weight" });
    await user.click(screen.getByRole("button", { name: "Increase weight" }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(0.3);
    expect(field).toHaveValue("0.1");

    rerender(
      <NumberField
        label="Weight"
        value={0.3}
        step={0.2}
        onValueChange={onValueChange}
      />,
    );
    expect(field).toHaveValue("0.3");
    expect(field).toHaveAttribute("aria-valuenow", "0.3");
  });

  it("commits bounded edits and keeps an invalid draft available for correction", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <NumberField
        label="Offset"
        min={-5}
        max={5}
        defaultValue={1}
        onValueChange={onValueChange}
      />,
    );
    const field = screen.getByRole("spinbutton", { name: "Offset" });

    await user.clear(field);
    await user.type(field, "-12");
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    expect(field).toHaveValue("-12");
    await user.keyboard("{Enter}");
    expect(field).toHaveValue("-5");
    expect(onValueChange).toHaveBeenLastCalledWith(-5);

    await user.clear(field);
    await user.type(field, "-{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a valid number.",
    );
    expect(field).toHaveValue("-");
    expect(field).toHaveAttribute("aria-invalid", "true");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(field).toHaveValue("-5");

    await user.clear(field);
    await user.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(field).toHaveValue("");
  });

  it("submits only the committed number and respects readonly and disabled fields", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <form aria-label="Order">
        <NumberField
          label="Quantity"
          name="quantity"
          min={1}
          max={12}
          defaultValue={2}
        />
        <button type="submit">Submit</button>
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Order" });
    const field = screen.getByRole("spinbutton", { name: "Quantity" });
    await user.clear(field);
    await user.type(field, "18");
    expect(new FormData(form).get("quantity")).toBe("2");
    await user.tab();
    expect(screen.getByRole("button", { name: "Submit" })).toHaveFocus();
    expect(new FormData(form).get("quantity")).toBe("12");

    rerender(
      <form aria-label="Order">
        <NumberField label="Quantity" name="quantity" value={4} readOnly />
      </form>,
    );
    expect(
      screen.getByRole("spinbutton", { name: "Quantity" }),
    ).toHaveAttribute("readonly");
    expect(
      screen.getByRole("button", { name: "Increase quantity" }),
    ).toBeDisabled();
    expect(new FormData(form).get("quantity")).toBe("4");

    rerender(
      <form aria-label="Order">
        <NumberField label="Quantity" name="quantity" value={4} disabled />
      </form>,
    );
    expect(screen.getByRole("spinbutton", { name: "Quantity" })).toBeDisabled();
    expect(new FormData(form).has("quantity")).toBe(false);
  });
});
