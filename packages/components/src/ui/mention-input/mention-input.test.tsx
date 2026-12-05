import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { MentionInput, type MentionOption } from "./index";

it("inserts a keyboard-selected mention with a stable ID and shifts its offsets on edit", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <MentionInput
      aria-label="Comment"
      options={[
        { id: "mira", label: "Mira Patel" },
        { id: "mina", label: "Mina Okafor" },
      ]}
      onValueChange={onValueChange}
    />,
  );
  const input = screen.getByRole("textbox", { name: "Comment" });
  await user.type(input, "Hi @mi");
  expect(screen.getByRole("listbox")).toBeVisible();
  await user.keyboard("{ArrowDown}{Enter}");
  expect(input).toHaveValue("Hi @Mina Okafor ");
  expect(onValueChange).toHaveBeenLastCalledWith({
    text: "Hi @Mina Okafor ",
    mentions: [
      { id: "mina", label: "Mina Okafor", trigger: "@", start: 3, end: 15 },
    ],
  });
  await user.keyboard("{Home}!");
  expect(onValueChange.mock.lastCall?.[0].mentions[0]).toMatchObject({
    id: "mina",
    start: 4,
    end: 16,
  });
  expect(screen.queryByRole("listbox")).toBeNull();
});

it("ignores an aborted async lookup when a later query finishes first", async () => {
  const requests = new Map<
    string,
    {
      signal: AbortSignal;
      resolve: (options: readonly MentionOption[]) => void;
    }
  >();
  const user = userEvent.setup();
  render(
    <MentionInput
      aria-label="Comment"
      debounceMs={0}
      loadOptions={(query, signal) =>
        new Promise((resolve) => {
          requests.set(query, { signal, resolve });
        })
      }
    />,
  );
  const input = screen.getByRole("textbox");
  await user.type(input, "@");
  await waitFor(() => expect(requests.has("")).toBe(true));
  await user.type(input, "m");
  await waitFor(() => expect(requests.has("m")).toBe(true));
  expect(requests.get("")?.signal.aborted).toBe(true);
  await act(async () => {
    requests.get("m")?.resolve([{ id: "mira", label: "Mira" }]);
  });
  expect(screen.getByRole("option", { name: "Mira" })).toBeVisible();
  await act(async () => {
    requests.get("")?.resolve([{ id: "sam", label: "Sam" }]);
  });
  expect(screen.queryByRole("option", { name: "Sam" })).toBeNull();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(input).toHaveValue("@m");
});
