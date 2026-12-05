import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Menubar } from "./index";

const menus = [
  {
    id: "file",
    label: "File",
    items: [
      { id: "new", label: "New" },
      { id: "save", label: "Save" },
    ],
  },
  {
    id: "edit",
    label: "Edit",
    items: [
      { id: "undo", label: "Undo", disabled: true },
      { id: "duplicate", label: "Duplicate" },
    ],
  },
];

it("moves between menus and calls a command before returning focus to its trigger", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  render(<Menubar menus={menus} onAction={onAction} />);
  const bar = screen.getByRole("menubar");
  const file = within(bar).getByRole("menuitem", { name: "File" });
  const edit = within(bar).getByRole("menuitem", { name: "Edit" });
  await user.tab();
  expect(file).toHaveFocus();
  await user.keyboard("{ArrowDown}{End}");
  expect(
    within(screen.getByRole("menu")).getByRole("menuitem", { name: "Save" }),
  ).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(
    within(screen.getByRole("menu")).getByRole("menuitem", {
      name: "Duplicate",
    }),
  ).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(onAction).toHaveBeenCalledExactlyOnceWith("duplicate", "edit");
  expect(edit).toHaveFocus();
  expect(screen.queryByRole("menu")).toBeNull();
});

it("dismisses on Escape and keeps Tab moving beyond the bar", async () => {
  const user = userEvent.setup();
  render(
    <>
      <Menubar menus={menus} />
      <button type="button">After</button>
    </>,
  );
  const file = screen.getByRole("menuitem", { name: "File" });
  await user.click(file);
  await user.keyboard("{Escape}");
  expect(file).toHaveFocus();
  expect(screen.queryByRole("menu")).toBeNull();
  await user.keyboard("{ArrowDown}{Tab}");
  expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  expect(screen.queryByRole("menu")).toBeNull();
});
