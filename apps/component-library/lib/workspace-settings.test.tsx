import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import WorkspaceSettings from "../../../packages/components/cli/recipes/workspace-settings";
import { getSiteSearchEntries } from "./site-search-entries";

afterEach(() =>
  localStorage.removeItem("zentauri-recipe:workspace-settings:v1"),
);

it("persists valid owner edits, restricts viewers and confirms a reset", async () => {
  const first = render(<WorkspaceSettings />);
  const name = () => screen.getByRole("textbox", { name: /Workspace name/ });
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  fireEvent.change(name(), { target: { value: "Northstar West" } });
  await screen.findByText("Northstar West", {}, { timeout: 3000 });
  first.unmount();
  render(<WorkspaceSettings />);
  expect(name()).toHaveValue("Northstar West");
  click("Viewer");
  expect(name()).toBeDisabled();
  expect(screen.getByRole("switch")).toBeDisabled();
  expect(screen.queryByText("Reset settings")).toBeNull();
  click("Owner");
  click("Reset settings");
  click("Keep settings");
  expect(name()).toHaveValue("Northstar West");
  click("Reset settings");
  click("Reset preferences");
  await screen.findByText("Northstar Operations", {}, { timeout: 3000 });
});

it("keeps failed edits available for retry", async () => {
  render(<WorkspaceSettings />);
  fireEvent.click(screen.getByText("Simulate save failure"));
  fireEvent.click(await screen.findByText("Retry save", {}, { timeout: 3000 }));
  expect(await screen.findByText("Off", {}, { timeout: 3000 })).toBeVisible();
  expect(getSiteSearchEntries()).toContainEqual(
    expect.objectContaining({ href: "/preview/recipes/workspace-settings" }),
  );
});
