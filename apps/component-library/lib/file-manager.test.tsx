import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import FileManager from "../../../packages/components/cli/recipes/file-manager";

afterEach(() => {
  vi.useRealTimers();
});

it("keeps the original destination through folder changes and restores archived files", async () => {
  vi.useFakeTimers();
  render(<FileManager />);
  const open = (name: string) =>
    fireEvent.click(screen.getByRole("treeitem", { name }));
  const contents = within(
    screen.getByRole("region", { name: "Folder contents" }),
  );
  open("Reports");
  fireEvent.change(screen.getByLabelText("Drop files or browse"), {
    target: { files: [new File(["Sample"], "budget.csv")] },
  });
  open("Design");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2500);
  });
  expect(contents.queryByText("budget.csv")).toBeNull();
  open("Reports");
  fireEvent.click(contents.getByLabelText("Archive budget.csv"));
  open("Archive");
  fireEvent.click(contents.getByLabelText("Restore budget.csv"));
  open("Reports");
  expect(contents.getByText("budget.csv")).toBeVisible();
  fireEvent.click(contents.getByText("budget.csv"));
  fireEvent.click(screen.getByRole("menuitem", { name: "Move to Design" }));
  open("Design");
  expect(contents.getByText("budget.csv")).toBeVisible();
});
