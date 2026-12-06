import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ReactionBar } from "./index";

it("adds and removes the viewer's reaction without overwriting the supplied count", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <ReactionBar
      onValueChange={onValueChange}
      reactions={[
        { id: "like", label: "Like", emoji: "👍", count: 3 },
        { id: "star", label: "Star", emoji: "⭐" },
      ]}
    />,
  );

  await user.click(screen.getByRole("button", { name: "Like, 3 reactions" }));
  expect(
    screen.getByRole("button", { name: "Like, 4 reactions" }),
  ).toHaveAttribute("aria-pressed", "true");
  const add = screen.getByRole("button", { name: "Add reaction" });
  await user.click(add);
  await user.click(screen.getByRole("button", { name: "Star" }));
  expect(add).toHaveFocus();
  await user.click(screen.getByRole("button", { name: "Star, 1 reaction" }));
  expect(add).toHaveFocus();
  expect(screen.queryByRole("button", { name: "Star, 1 reaction" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Like, 4 reactions" }));
  expect(
    screen.getByRole("button", { name: "Like, 3 reactions" }),
  ).toHaveAttribute("aria-pressed", "false");
  expect(onValueChange.mock.calls).toEqual([
    [["like"]],
    [["like", "star"]],
    [["like"]],
    [[]],
  ]);
});
