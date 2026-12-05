import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { BottomNavigation } from "./index";

it("preserves native destinations, marks the current route, and intercepts unmodified navigation", async () => {
  const user = userEvent.setup();
  const items = [
    { id: "home", href: "#home", label: "Home" },
    { id: "inbox", href: "#inbox", label: "Inbox" },
  ];
  const onNavigate = vi.fn((_item, event) => event.preventDefault());
  const { rerender } = render(
    <BottomNavigation
      aria-label="Workspace"
      items={items}
      activeId="home"
      onNavigate={onNavigate}
    />,
  );
  const nav = screen.getByRole("navigation", { name: "Workspace" });
  const home = within(nav).getByRole("link", { name: "Home" });
  const inbox = within(nav).getByRole("link", { name: "Inbox" });
  expect(home).toHaveAttribute("aria-current", "page");
  expect(inbox).toHaveAttribute("href", "#inbox");
  fireEvent.click(inbox, { ctrlKey: true });
  expect(onNavigate).not.toHaveBeenCalled();
  await user.click(inbox);
  expect(onNavigate.mock.calls[0]?.[0]).toEqual(items[1]);
  rerender(
    <BottomNavigation
      aria-label="Workspace"
      items={items}
      activeId="inbox"
      onNavigate={onNavigate}
    />,
  );
  expect(inbox).toHaveAttribute("aria-current", "page");
  expect(home).not.toHaveAttribute("aria-current");
});
