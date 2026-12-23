import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AgendaList } from "./index";
const start = Date.parse("2027-04-12T23:30:00Z");
const first = { id: "a", start, end: start + 3600000, title: "Handoff" };
const next = {
  id: "b",
  start: first.end,
  end: first.end + 1800000,
  title: "Review",
};
it("sorts events by instant, shows overnight ends and regroups in the selected zone", () => {
  const events = [next, first];
  const { rerender } = render(<AgendaList events={events} />);
  expect(screen.getAllByRole("list")).toHaveLength(2);
  expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(
    /Tuesday, April 13/,
  );
  expect(
    screen.getAllByRole("listitem")[0]!.querySelector("time"),
  ).toHaveTextContent(/^11:30 PM GMT$/);
  expect(events[0]).toBe(next);
  rerender(<AgendaList events={events} timeZone="Asia/Kolkata" />);
  const list = screen.getByRole("list", { name: /Tuesday, April 13/ });
  const rows = within(list).getAllByRole("listitem");
  expect(rows[0]).toHaveTextContent("Handoff");
  expect(rows[1]).toHaveTextContent("Review");
  expect(list.querySelector("time")).toHaveAttribute(
    "datetime",
    "2027-04-12T23:30:00.000Z",
  );
});
it("marks only active intervals and renders caller actions", () => {
  const open = vi.fn();
  render(
    <AgendaList
      events={[
        first,
        { ...next, actions: <button onClick={open}>Details</button> },
      ]}
      now={first.end}
    />,
  );
  expect(screen.getByText("In progress").closest("li")).toHaveTextContent(
    "Review",
  );
  fireEvent.click(screen.getByRole("button", { name: "Details" }));
  expect(open).toHaveBeenCalledOnce();
});
it("omits unusable times and reports invalid zone names", () => {
  const { rerender } = render(
    <AgendaList
      events={[
        { ...first, end: NaN },
        { ...next, start: next.end },
      ]}
      emptyState="Free today"
    />,
  );
  expect(screen.getByRole("status")).toHaveTextContent("Free today");
  rerender(<AgendaList events={[first]} timeZone="Bad/Zone" />);
  expect(screen.getByRole("alert")).toBeVisible();
});
