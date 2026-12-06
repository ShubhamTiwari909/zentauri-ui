import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SwipeActions } from "./index";

it("exposes the same actions via touch and via a keyboard-operable button", () => {
  const archive = vi.fn();
  render(
    // A link ancestor should not prevent the row from handling a swipe.
    <div role="link">
      <SwipeActions
        actions={[{ id: "archive", label: "Archive", onAction: archive }]}
      >
        <span>Weekly dispatch</span>
      </SwipeActions>
    </div>,
  );
  const row = screen.getByText("Weekly dispatch");
  const trigger = screen.getByRole("button", { name: "Row actions" });
  const pointer = {
    pointerId: 1,
    isPrimary: true,
    pointerType: "touch",
    clientY: 10,
  };
  expect(screen.queryByRole("button", { name: "Archive" })).toBeNull();

  fireEvent.pointerDown(row, { ...pointer, clientX: 110 });
  fireEvent.pointerUp(row, { ...pointer, clientX: 30, clientY: 120 });
  expect(trigger).toHaveAttribute("aria-expanded", "false");

  fireEvent.pointerDown(row, { ...pointer, clientX: 110 });
  fireEvent.pointerUp(row, { ...pointer, clientX: 30 });
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  fireEvent.keyDown(screen.getByRole("button", { name: "Archive" }), {
    key: "Escape",
  });
  expect(trigger).toHaveFocus();

  fireEvent.click(trigger);
  screen.getByRole("button", { name: "Archive" }).focus();
  fireEvent.pointerDown(row, { ...pointer, clientX: 30 });
  fireEvent.pointerUp(row, { ...pointer, clientX: 110 });
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute("aria-expanded", "false");

  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "Archive" }));
  expect(archive).toHaveBeenCalledOnce();
  expect(trigger).toHaveAttribute("aria-expanded", "false");
});
