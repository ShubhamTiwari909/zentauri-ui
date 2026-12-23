import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ResponseActions } from "./index";
afterEach(() => vi.unstubAllGlobals());
const button = (name: string) => screen.getByRole("button", { name });
it("shows only Stop during a stream and honors disabled without submitting the form", () => {
  const stop = vi.fn(),
    retry = vi.fn(),
    submit = vi.fn();
  const view = (streaming: boolean, disabled = false) => (
    <form onSubmit={submit}>
      <ResponseActions
        text="Answer"
        streaming={streaming}
        disabled={disabled}
        onRetry={retry}
        onStop={stop}
      />
    </form>
  );
  const { rerender } = render(view(true));
  expect(screen.getAllByRole("button")).toHaveLength(1);
  fireEvent.click(button("Stop"));
  expect(stop).toHaveBeenCalledOnce();
  rerender(view(false, true));
  fireEvent.click(button("Retry"));
  expect(retry).not.toHaveBeenCalled();
  rerender(view(false));
  fireEvent.click(button("Retry"));
  expect(retry).toHaveBeenCalledOnce();
  expect(submit).not.toHaveBeenCalled();
});
it("lets the caller change and clear a rating", () => {
  const change = vi.fn();
  render(<ResponseActions feedback="helpful" onFeedbackChange={change} />);
  expect(button("Helpful")).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(button("Not helpful"));
  fireEvent.click(button("Helpful"));
  expect(change.mock.calls).toEqual([["unhelpful"], [null]]);
});
it("reports clipboard failure and resets copied state for new text", async () => {
  const writeText = vi
    .fn()
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const done = vi.fn();
  const { rerender } = render(<ResponseActions text="Answer" onCopy={done} />);
  fireEvent.click(button("Copy"));
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(done).not.toHaveBeenCalled();
  fireEvent.click(button("Copy"));
  expect(await screen.findByText("Copied")).toBeVisible();
  expect(done).toHaveBeenCalledWith("Answer");
  expect(writeText).toHaveBeenCalledWith("Answer");
  rerender(<ResponseActions text="Replacement" />);
  expect(button("Copy")).toBeVisible();
});
