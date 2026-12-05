import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  ConversationThread,
  conversationThreadAppearances,
  type ConversationMessage,
} from ".";

describe("ConversationThread", () => {
  it("exposes 26 appearances and renders rich content with a stream status", () => {
    expect(conversationThreadAppearances).toHaveLength(26);
    render(
      <ConversationThread
        streaming
        messages={[
          {
            id: "one",
            role: "assistant",
            content: <a href="/tracking">Track order</a>,
          },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Track order" })).toHaveAttribute(
      "href",
      "/tracking",
    );
    expect(screen.getByRole("log")).toHaveAttribute("aria-live", "off");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Assistant is responding",
    );
  });

  it("preserves the reader's scroll position and can jump to the latest message", () => {
    const first: ConversationMessage = {
      id: "one",
      role: "user",
      content: "First",
    };
    const { rerender } = render(<ConversationThread messages={[first]} />);
    const log = screen.getByRole("log");
    Object.defineProperties(log, {
      scrollHeight: { value: 400 },
      clientHeight: { value: 100 },
    });
    fireEvent.scroll(log, { target: { scrollTop: 30 } });
    rerender(
      <ConversationThread
        messages={[first, { id: "two", role: "assistant", content: "Second" }]}
      />,
    );
    expect(log.scrollTop).toBe(30);
    fireEvent.click(screen.getByRole("button", { name: "Jump to latest" }));
    expect(log.scrollTop).toBe(400);
    expect(screen.queryByRole("button", { name: "Jump to latest" })).toBeNull();
  });
});
