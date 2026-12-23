import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import AppointmentBooking from "../../../packages/components/cli/recipes/appointment-booking";
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const book = () => button("Book consultation");
it("prevents double booking, keeps the instant across zone changes and releases cancelled slots", () => {
  render(<AppointmentBooking />);
  expect(book()).toBeDisabled();
  fireEvent.click(screen.getAllByRole("radio")[0]!);
  fireEvent.click(book());
  expect(book()).toBeDisabled();
  expect(screen.getAllByRole("radio")[0]).toBeDisabled();
  expect(button(/Cancel consultation on .*9:00 AM/)).toBeVisible();
  fireEvent.change(screen.getByLabelText("Time zone"), {
    target: { value: "Asia/Kolkata" },
  });
  fireEvent.click(button(/Cancel consultation on .*6:30 PM/));
  expect(screen.getAllByRole("radio")[0]).toBeEnabled();
  expect(screen.getByText("No consultations booked yet.")).toBeVisible();
});
it("clears pending choices and handles empty, skipped and ambiguous times", () => {
  render(<AppointmentBooking />);
  const change = (value: string) =>
    fireEvent.change(screen.getByLabelText("Date and time"), {
      target: { value },
    });
  fireEvent.click(screen.getAllByRole("radio")[1]!);
  change("2027-04-15T10:00");
  expect(book()).toBeDisabled();
  expect(screen.getByText(/No openings/)).toBeVisible();
  change("2027-03-14T02:30");
  expect(screen.getByRole("alert")).toBeVisible();
  change("2027-11-07T01:30");
  expect(screen.getByLabelText(/Second/)).toBeVisible();
  expect(screen.queryByText("Available times", { exact: false })).toBeNull();
  fireEvent.click(button("Reset search"));
  expect(screen.getAllByRole("radio")).toHaveLength(4);
  expect(book()).toBeDisabled();
});
