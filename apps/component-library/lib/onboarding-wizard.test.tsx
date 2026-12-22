import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import Onboarding from "../../../packages/components/cli/recipes/onboarding-wizard";
it("blocks blank steps, retains edits through review and resets after completion", () => {
  render(<Onboarding />);
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  const fill = (name: string, value: string) =>
    fireEvent.change(screen.getByLabelText(name), { target: { value } });
  fill("Display name", "  ");
  click("Continue");
  expect(screen.getByLabelText("Display name")).toHaveFocus();
  fill("Display name", "Jane");
  click("Continue");
  expect(screen.getByRole("heading")).toHaveFocus();
  click("Continue");
  expect(screen.getByText("Enter a workspace name.")).toBeVisible();
  fill("Workspace name", "Design");
  click("Continue");
  click("Back");
  click("Back");
  fill("Display name", "Ava");
  click("Continue");
  expect(screen.getByLabelText("Workspace name")).toHaveValue("Design");
  click("Continue");
  expect(screen.getByText("Ava")).toBeVisible();
  click("Finish setup");
  click("Start over");
  expect(screen.getByLabelText("Display name")).toHaveValue("");
});
