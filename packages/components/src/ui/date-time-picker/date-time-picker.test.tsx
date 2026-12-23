import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { DateTimePicker, resolveDateTime } from "./index";
const zone = "America/New_York";
const fold = { local: "2026-11-01T01:30", timeZone: zone };
it("resolves fractional offsets independently of the browser clock", () => {
  expect(
    resolveDateTime({ timeZone: "Asia/Kathmandu", local: "2026-01-01T00:00" })
      .instant,
  ).toBe("2025-12-31T18:15:00.000Z");
  expect(
    resolveDateTime({
      timeZone: "Australia/Lord_Howe",
      local: "2026-04-05T01:45",
    }).instants,
  ).toEqual(["2026-04-04T14:45:00.000Z", "2026-04-04T15:15:00.000Z"]);
});
it("distinguishes empty, invalid and skipped dates without normalizing them", () => {
  expect(resolveDateTime({ ...fold, local: "" }).status).toBe("empty");
  expect(resolveDateTime({ ...fold, local: "2026-02-29T10:00" }).status).toBe(
    "invalid",
  );
  expect(resolveDateTime({ ...fold, timeZone: "Bad/Zone" }).status).toBe(
    "invalid",
  );
  const value = { ...fold, local: "2026-03-08T02:30" };
  expect(resolveDateTime(value).status).toBe("gap");
  render(<DateTimePicker value={value} onValueChange={vi.fn()} />);
  expect(screen.getByRole("alert")).toBeVisible();
  expect(screen.getByLabelText("Date and time")).toBeInvalid();
});
it("requires an explicit occurrence and clears it when the zone changes", () => {
  const change = vi.fn();
  const { rerender, container } = render(
    <DateTimePicker name="starts" value={fold} onValueChange={change} />,
  );
  expect(resolveDateTime(fold).status).toBe("ambiguous");
  expect(container.querySelector('[name="starts"]')).toBeNull();
  fireEvent.click(screen.getByLabelText(/Second/));
  expect(change).toHaveBeenCalledWith(
    { ...fold, occurrence: "later" },
    expect.objectContaining({ instant: "2026-11-01T06:30:00.000Z" }),
  );
  rerender(
    <DateTimePicker
      name="starts"
      value={{ ...fold, occurrence: "later" }}
      onValueChange={change}
    />,
  );
  expect(container.querySelector('[name="starts"]')).toHaveValue(
    "2026-11-01T06:30:00.000Z",
  );
  fireEvent.change(screen.getByLabelText("Time zone"), {
    target: { value: "UTC" },
  });
  expect(change).toHaveBeenLastCalledWith(
    { ...fold, timeZone: "UTC" },
    expect.objectContaining({ instant: "2026-11-01T01:30:00.000Z" }),
  );
});
