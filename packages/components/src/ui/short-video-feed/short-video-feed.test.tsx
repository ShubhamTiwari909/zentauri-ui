import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ShortVideoFeed } from "./index";

it("updates the active clip and gives only that clip native controls", () => {
  const onActiveItemChange = vi.fn();
  const { container } = render(
    <ShortVideoFeed
      onActiveItemChange={onActiveItemChange}
      items={[
        { id: "one", title: "First clip", src: "/one.mp4" },
        {
          id: "two",
          title: "Second clip",
          src: "/two.mp4",
          captions: { src: "/two.vtt", language: "en", label: "English" },
        },
      ]}
    />,
  );
  const [first, second] = container.querySelectorAll("video");
  expect(first).toHaveAttribute("controls");
  expect(second).not.toHaveAttribute("controls");
  expect(second?.querySelector("track")).toHaveAttribute("kind", "captions");

  fireEvent.click(screen.getByRole("button", { name: "Next video" }));
  expect(first).not.toHaveAttribute("controls");
  expect(first?.closest("article")).toHaveAttribute("inert");
  expect(second).toHaveAttribute("controls");
  expect(onActiveItemChange).toHaveBeenCalledExactlyOnceWith("two");
  expect(screen.getByRole("button", { name: "Next video" })).toBeDisabled();
});
