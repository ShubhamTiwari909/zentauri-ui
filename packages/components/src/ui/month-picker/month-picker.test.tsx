import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { MonthPicker } from "./index";

it("chooses a bounded month by keyboard and submits a timezone-independent value", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <form aria-label="Report">
      <MonthPicker
        locale="en"
        defaultValue="2026-12"
        min="2026-11"
        max="2027-02"
        name="period"
        onValueChange={onValueChange}
      />
    </form>,
  );
  const trigger = screen.getByRole("button", { name: "December 2026" });
  await user.click(trigger);
  expect(
    screen.getByRole("button", { name: "December 2026", pressed: true }),
  ).toHaveFocus();
  expect(screen.getByRole("button", { name: "October 2026" })).toBeDisabled();
  await user.keyboard("{ArrowRight}{Enter}");
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2027-01");
  expect(screen.getByRole("button", { name: "January 2027" })).toHaveFocus();
  const form = screen.getByRole<HTMLFormElement>("form");
  expect(new FormData(form).get("period")).toBe("2027-01");
});

it("sorts a range selected in reverse chronological order", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <MonthPicker
      locale="en"
      mode="range"
      defaultValue={{ from: "2026-01", to: "2026-02" }}
      onValueChange={onValueChange}
    />,
  );
  await user.click(
    screen.getByRole("button", { name: /January 2026.*February 2026/ }),
  );
  await user.click(screen.getByRole("button", { name: "May 2026" }));
  expect(onValueChange).toHaveBeenLastCalledWith({ from: "2026-05" });
  expect(screen.getByRole("dialog")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "March 2026" }));
  expect(onValueChange).toHaveBeenLastCalledWith({
    from: "2026-03",
    to: "2026-05",
  });
  expect(screen.queryByRole("dialog")).toBeNull();
});
