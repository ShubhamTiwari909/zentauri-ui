import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { filterSearchSuggestions } from "@zentauri-ui/zentauri-components/ui/search";

import AgentWorkspace from "../../../packages/components/cli/recipes/agent-workspace";
import { getSiteSearchEntries } from "./site-search-entries";

function sendMessage(text: string) {
  const editor = screen.getByRole("textbox", { name: "Message the agent" });
  fireEvent.change(editor, { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  return editor;
}

it.each([
  ["Approve", "Approved. The demo recorded the delivery update."],
  ["Deny", "Denied. The delivery update was skipped."],
])("records %s after streaming a cited reply", async (button, result) => {
  render(<AgentWorkspace />);
  const editor = sendMessage("Check order ORD-1047");
  expect(screen.getByRole("button", { name: "Stop" })).toBeEnabled();

  const citation = await screen.findByRole(
    "link",
    { name: "Source 1: Order ORD-1047 record" },
    { timeout: 6000 },
  );
  const sources = screen.getByRole("region", { name: "Sources" });
  expect(citation).toHaveAttribute("href", `#${sources.id}`);
  expect(editor).toBeDisabled();

  fireEvent.click(screen.getByRole("button", { name: button }));
  expect(screen.getByRole("button", { name: "Approve" })).toBeDisabled();
  expect(await screen.findByText(result, {}, { timeout: 3000 })).toBeVisible();
  expect(editor).toBeEnabled();
});

it("cancels a response without creating an approval and lets the user send again", async () => {
  render(<AgentWorkspace />);
  const editor = sendMessage("Check the order");
  fireEvent.click(screen.getByRole("button", { name: "Stop" }));

  expect(screen.getByText("Response stopped.")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  expect(editor).toBeEnabled();

  sendMessage("Try again");
  expect(
    await screen.findByRole("button", { name: "Approve" }, { timeout: 6000 }),
  ).toBeEnabled();
});

it("finds the recipe by a tool approval task in site search", () => {
  const items = getSiteSearchEntries();
  expect(
    filterSearchSuggestions({ query: "tool approvals", items }),
  ).toContainEqual(
    expect.objectContaining({ href: "/preview/recipes/agent-workspace" }),
  );
});
