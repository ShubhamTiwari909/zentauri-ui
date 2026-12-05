import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { useScrollAnchor } from ".";

function Example({
  entries,
  follow = true,
}: {
  entries: number;
  follow?: boolean;
}) {
  const { viewportRef, contentRef, onScroll, isAtBottom, scrollToBottom } =
    useScrollAnchor({ follow, changeKey: entries });
  return (
    <>
      <div ref={viewportRef} role="log" onScroll={onScroll}>
        <div ref={contentRef}>{entries}</div>
      </div>
      {!isAtBottom && <button onClick={scrollToBottom}>Jump to latest</button>}
    </>
  );
}

it("follows changes while anchored and preserves a reader's position until they jump", () => {
  const { rerender } = render(<Example entries={1} />);
  const log = screen.getByRole("log");
  Object.defineProperties(log, {
    scrollHeight: { value: 400 },
    clientHeight: { value: 100 },
  });
  rerender(<Example entries={2} />);
  expect(log.scrollTop).toBe(400);

  fireEvent.scroll(log, { target: { scrollTop: 45 } });
  rerender(<Example entries={3} />);
  expect(log.scrollTop).toBe(45);
  fireEvent.click(screen.getByRole("button", { name: "Jump to latest" }));
  expect(log.scrollTop).toBe(400);
  expect(screen.queryByRole("button")).toBeNull();
});

it("leaves the viewport alone when automatic following is disabled", () => {
  const { rerender } = render(<Example entries={1} follow={false} />);
  const log = screen.getByRole("log");
  Object.defineProperty(log, "scrollHeight", { value: 400 });
  rerender(<Example entries={2} follow={false} />);
  expect(log.scrollTop).toBe(0);
});
