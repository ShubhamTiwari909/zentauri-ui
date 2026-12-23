import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { StreamingResponse } from "./index";
const sources = [
  { id: "a", title: "Guide", href: "/guide" },
  { id: "b", title: "Notes", href: "#notes" },
];
it("preserves unfinished syntax until a later chunk closes it", () => {
  const { container, rerender } = render(
    <StreamingResponse streaming text="**Start" />,
  );
  expect(screen.getByText("**Start")).toBeVisible();
  expect(container.firstChild).toHaveAttribute("aria-live", "off");
  rerender(<StreamingResponse text={"**Start**\n- Use `id`\n- Save"} />);
  expect(container.querySelector("strong")).toHaveTextContent("Start");
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(container.querySelector("code")).toHaveTextContent("id");
  expect(container.firstChild).toHaveAttribute("aria-busy", "false");
});
it("numbers sources by first mention and ignores unknown or unsafe links", () => {
  render(
    <StreamingResponse
      text="[[b]] [[a]] [[b]] [[no]] [[bad]]"
      sources={[
        ...sources,
        { id: "bad", title: "Bad", href: "javascript:alert(1)" },
      ]}
    />,
  );
  expect(screen.getAllByRole("link", { name: "Source 1: Notes" })).toHaveLength(
    2,
  );
  expect(screen.getByRole("link", { name: "Source 2: Guide" })).toHaveAttribute(
    "href",
    "/guide",
  );
  expect(
    within(screen.getByRole("region", { name: "Sources" })).getAllByRole(
      "link",
    ),
  ).toHaveLength(2);
  expect(screen.getByText(/\[\[no\]\] \[\[bad\]\]/)).toBeVisible();
});
it("keeps code, HTML and plain text literal", () => {
  const text = "```html\n<img> [[a]]\n```";
  const { container, rerender } = render(
    <StreamingResponse sources={sources} text={text.slice(0, -2)} />,
  );
  expect(container).toHaveTextContent("```html");
  rerender(<StreamingResponse text={text} sources={sources} />);
  expect(container.querySelector("pre code")).toHaveTextContent("<img> [[a]]");
  expect(container.querySelector("img,a")).toBeNull();
  rerender(
    <StreamingResponse
      format="plain"
      text="**Title** [[a]] <img>"
      sources={sources}
    />,
  );
  expect(container).toHaveTextContent("**Title** [[a]] <img>");
  expect(container.querySelector("strong,img,a")).toBeNull();
});
