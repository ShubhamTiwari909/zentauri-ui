import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FollowText } from "./index";

describe("FollowText", () => {
  it("exposes the phrase once and preserves multi-codepoint graphemes", () => {
    const { container } = render(<FollowText as="h2">Hi 👩‍🚀</FollowText>);
    expect(
      screen.getByRole("heading", { level: 2, name: "Hi 👩‍🚀" }),
    ).toBeInTheDocument();
    const letters = container.querySelectorAll('[aria-hidden="true"] > span');
    expect(Array.from(letters, (letter) => letter.textContent)).toEqual([
      "H",
      "i",
      "👩‍🚀",
    ]);
  });
});
