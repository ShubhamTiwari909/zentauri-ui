import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import SupportAssistant from "../../../packages/components/cli/recipes/support-assistant";
afterEach(() => vi.useRealTimers());
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
it("stops a partial answer, retries without duplicate history and preserves ratings across turns", () => {
  vi.useFakeTimers();
  render(<SupportAssistant />);
  click("How do I upload files?");
  advance(450);
  click("Stop");
  const log = screen.getByRole("log");
  const stopped = log.textContent;
  advance(9000);
  expect(log.textContent).toEqual(stopped);
  expect(screen.getByText("Reply stopped")).toBeVisible();
  click("Retry");
  advance(9000);
  expect(log.querySelectorAll('[data-role="assistant"]')).toHaveLength(1);
  expect(
    screen.getByRole("link", { name: "Source 1: Upload Queue" }),
  ).toBeVisible();
  click("Helpful");
  click("How do I filter a range?");
  click("Plain text");
  advance(9000);
  expect(log).toHaveTextContent("[[filters]]");
  expect(screen.queryByRole("link")).toBeNull();
  click("Plain text");
  expect(
    screen.getByRole("link", { name: "Source 1: Filter Builder" }),
  ).toBeVisible();
  expect(
    screen
      .getAllByRole("button", { name: "Helpful" })
      .map((b) => b.getAttribute("aria-pressed")),
  ).toEqual(["true", "false"]);
});
it("handles unsupported questions locally and clears the submitted draft", () => {
  vi.useFakeTimers();
  render(<SupportAssistant />);
  const editor = screen.getByRole("textbox", { name: "Ask about Zentauri" });
  fireEvent.change(editor, { target: { value: "What is the weather?" } });
  click("Send");
  advance(7000);
  expect(editor).toHaveValue("");
  expect(screen.getByRole("log")).toHaveTextContent("This local demo covers");
});
