import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ToggleGroup } from "./index";

const options = [
  { value: "table", label: "Table" },
  { value: "list", label: "List", disabled: true },
  { value: "grid", label: "Grid" },
];

it("moves focus without changing selection and keeps one option selected", async () => {
  const user = userEvent.setup();
  render(
    <ToggleGroup
      aria-label="Layout"
      options={options}
      defaultValue={["table"]}
      requireSelection
    />,
  );
  await user.tab();
  const table = screen.getByRole("button", { name: "Table" });
  const grid = screen.getByRole("button", { name: "Grid" });
  expect(table).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(grid).toHaveFocus();
  expect(table).toHaveAttribute("aria-pressed", "true");
  await user.keyboard(" ");
  expect(grid).toHaveAttribute("aria-pressed", "true");
  expect(table).toHaveAttribute("aria-pressed", "false");
  await user.keyboard(" ");
  expect(grid).toHaveAttribute("aria-pressed", "true");
});

it("emits multiple selected values while respecting the controlled prop", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <ToggleGroup
      options={options}
      selectionMode="multiple"
      value={["table"]}
      onValueChange={onValueChange}
    />,
  );
  const grid = screen.getByRole("button", { name: "Grid" });
  await user.click(grid);
  expect(onValueChange).toHaveBeenLastCalledWith(["table", "grid"]);
  expect(grid).toHaveAttribute("aria-pressed", "false");
});
