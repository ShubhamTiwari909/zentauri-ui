import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MentionInput, type MentionOption } from "./index";

it("inserts a keyboard-selected mention with a stable ID and shifts its offsets on edit", () => {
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
  fireEvent.focus(input);
  fireEvent.change(input, {
    target: { value: "Hi @mi", selectionStart: 6, selectionEnd: 6 },
  });
  expect(screen.getByRole("listbox")).toBeVisible();
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(input).toHaveValue("Hi @Mina Okafor ");
  expect(onValueChange).toHaveBeenLastCalledWith({
    text: "Hi @Mina Okafor ",
    mentions: [
      { id: "mina", label: "Mina Okafor", trigger: "@", start: 3, end: 15 },
    ],
  });
  fireEvent.change(input, {
    target: { value: "!Hi @Mina Okafor ", selectionStart: 1, selectionEnd: 1 },
  });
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
  fireEvent.focus(input);
  fireEvent.change(input, {
    target: { value: "@", selectionStart: 1, selectionEnd: 1 },
  });
  await waitFor(() => expect(requests.has("")).toBe(true));
  const firstRequest = requests.get("")!;
  fireEvent.change(input, {
    target: { value: "@m", selectionStart: 2, selectionEnd: 2 },
  });
  await waitFor(() => expect(requests.has("m")).toBe(true));
  expect(firstRequest.signal.aborted).toBe(true);
  await act(async () => {
    requests.get("m")?.resolve([{ id: "mira", label: "Mira" }]);
  });
  expect(screen.getByRole("option", { name: "Mira" })).toBeVisible();
  await act(async () => {
    firstRequest.resolve([{ id: "sam", label: "Sam" }]);
  });
  expect(screen.queryByRole("option", { name: "Sam" })).toBeNull();
  fireEvent.keyDown(input, { key: "Escape" });
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(input).toHaveValue("@m");
});
