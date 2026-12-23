import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AvailabilityPicker } from "./index";
const start = Date.parse("2027-11-07T05:00:00Z");
const first = { id: "first", start, end: start + 1800000 };
const second = { id: "second", start: start + 3600000, end: start + 5400000 };
it("sorts repeated hours by instant and gives them distinct names", () => {
  const select = vi.fn();
  const slots = [second, first];
  render(
    <AvailabilityPicker
      slots={slots}
      value={null}
      onValueChange={select}
      timeZone="America/New_York"
    />,
  );
  const radios = screen.getAllByRole("radio");
  expect(radios[0]).toHaveAccessibleName(/1:00 AM GMT-4/);
  expect(radios[1]).toHaveAccessibleName(/1:00 AM GMT-5/);
  fireEvent.click(radios[1]!);
  expect(select).toHaveBeenCalledWith("second", second);
  expect(slots[0]).toBe(second);
});
it("keeps the selected ID through a zone change and excludes unavailable slots from form data", () => {
  const select = vi.fn();
  const view = (timeZone: string, disabled = false) => (
    <form>
      <AvailabilityPicker
        timeZone={timeZone}
        name="slot"
        slots={[{ ...first, disabled }]}
        value="first"
        onValueChange={select}
      />
    </form>
  );
  const { rerender, container } = render(view("UTC"));
  expect(screen.getByRole("radio")).toHaveAccessibleName(/Sunday, November 7/);
  expect(screen.getByRole("radio")).toHaveAccessibleName(/5:00 AM GMT –/);
  rerender(view("America/Los_Angeles"));
  expect(screen.getByRole("radio")).toHaveAccessibleName(
    /Saturday, November 6/,
  );
  expect(new FormData(container.querySelector("form")!).get("slot")).toBe(
    "first",
  );
  rerender(view("UTC", true));
  expect(screen.getByRole("alert")).toBeVisible();
  expect(screen.getByRole("radio")).toBeDisabled();
  expect(new FormData(container.querySelector("form")!).has("slot")).toBe(
    false,
  );
  expect(select).not.toHaveBeenCalled();
});
it("handles invalid intervals, empty results and invalid zones", () => {
  const props = {
    slots: [{ ...first, end: start }],
    value: null,
    onValueChange: vi.fn(),
  };
  const { rerender } = render(<AvailabilityPicker {...props} />);
  expect(screen.getByRole("status")).toHaveTextContent("No times available");
  rerender(<AvailabilityPicker {...props} timeZone="Bad/Zone" />);
  expect(screen.getByRole("alert")).toHaveTextContent("time zone");
});
