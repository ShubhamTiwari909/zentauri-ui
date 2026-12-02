import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Sidebar, type SidebarProps } from "./index";

const groups = [
  {
    label: "Workspace",
    items: [
      { label: "Orders", href: "/orders" },
      { label: "Returns", href: "/returns" },
    ],
  },
];

describe("Sidebar", () => {
  it("marks the current link and collapses desktop navigation", async () => {
    const user = userEvent.setup();
    render(<Sidebar title="Operations" groups={groups} activeHref="/orders" />);

    const navigation = screen.getByRole("navigation");
    expect(
      within(navigation).getByRole("link", { name: "Orders" }),
    ).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    const expand = screen.getByRole("button", { name: "Expand sidebar" });
    expect(expand).toHaveFocus();
    expect(expand).toHaveAttribute("aria-expanded", "false");
    expect(navigation).toHaveAttribute("hidden");

    await user.click(expand);
    expect(navigation).not.toHaveAttribute("hidden");
  });

  it("allows a controlled desktop layout", async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();
    render(
      <Sidebar
        title="Operations"
        groups={groups}
        collapsed
        onCollapsedChange={onCollapsedChange}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Expand sidebar" });
    await user.click(trigger);
    expect(onCollapsedChange).toHaveBeenCalledWith(false);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("closes mobile navigation after selection and supports Escape", async () => {
    const user = userEvent.setup();
    const desktop = window.matchMedia("(min-width: 48rem)");
    vi.mocked(window.matchMedia).mockReturnValueOnce({
      ...desktop,
      matches: false,
    });
    const onNavigate = vi.fn<NonNullable<SidebarProps["onNavigate"]>>(
      (_, event) => event.preventDefault(),
    );
    render(
      <Sidebar
        title="Operations"
        appearance="teal"
        groups={groups}
        onNavigate={onNavigate}
      />,
    );

    const opener = screen.getByRole("button", { name: "Open sidebar" });
    const tealSurface = "bg-[var(--zui-sidebar-teal-bg,#f0fdfa)]";
    expect(opener.parentElement).toHaveClass(tealSurface);
    expect(screen.getByRole("navigation").parentElement).toHaveClass(
      tealSurface,
    );
    await user.click(opener);
    let drawer = screen.getByRole("dialog", { name: "Operations" });
    expect(drawer).toHaveClass(tealSurface);
    await user.click(within(drawer).getByRole("link", { name: "Returns" }));
    expect(onNavigate).toHaveBeenCalledWith("/returns", expect.anything());
    expect(drawer).not.toBeInTheDocument();

    await user.click(opener);
    drawer = screen.getByRole("dialog", { name: "Operations" });
    await user.keyboard("{Escape}");
    expect(drawer).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
});
