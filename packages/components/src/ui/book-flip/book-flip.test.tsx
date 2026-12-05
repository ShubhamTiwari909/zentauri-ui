import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BookFlip } from "./index";

describe("BookFlip", () => {
  it("navigates by button and keyboard and exposes only the current page", () => {
    render(
      <BookFlip
        pages={[
          <a key="one" href="#one">
            One
          </a>,
          <a key="two" href="#two">
            Two
          </a>,
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "One" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByRole("status")).toHaveTextContent("Page 2 of 2");
    expect(screen.queryByRole("link", { name: "One" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next page" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    fireEvent.keyDown(screen.getByRole("group", { name: "Book" }), {
      key: "Home",
    });
    expect(screen.getByRole("status")).toHaveTextContent("Page 1 of 2");
  });
});
