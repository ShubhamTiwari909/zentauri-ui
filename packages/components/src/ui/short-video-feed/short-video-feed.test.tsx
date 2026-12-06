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

it("keeps the active clip visible when new items arrive and reanchors after removal", () => {
  const first = { id: "one", title: "First clip", src: "/one.mp4" };
  const second = { id: "two", title: "Second clip", src: "/two.mp4" };
  const added = { id: "new", title: "New clip", src: "/new.mp4" };
  const onActiveItemChange = vi.fn();
  const { rerender } = render(
    <ShortVideoFeed
      items={[first, second]}
      onActiveItemChange={onActiveItemChange}
    />,
  );
  const list = screen.getByRole("group", { name: "Video clips" });
  Object.defineProperty(list, "clientHeight", { value: 480 });
  list.scrollTop = 480;
  fireEvent.scroll(list);
  expect(screen.getByText("2 / 2")).toBeVisible();

  rerender(
    <ShortVideoFeed
      items={[added, first, second]}
      onActiveItemChange={onActiveItemChange}
    />,
  );
  expect(list.scrollTop).toBe(960);
  expect(screen.getByText("3 / 3")).toBeVisible();
  expect(
    screen.getByRole("article", { name: "Second clip" }),
  ).not.toHaveAttribute("inert");

  rerender(
    <ShortVideoFeed
      items={[added, first]}
      onActiveItemChange={onActiveItemChange}
    />,
  );
  expect(list.scrollTop).toBe(0);
  expect(onActiveItemChange.mock.calls).toEqual([["two"], ["new"]]);
  expect(screen.getByText("1 / 2")).toBeVisible();
  expect(screen.getByRole("article", { name: "New clip" })).not.toHaveAttribute(
    "inert",
  );
});
