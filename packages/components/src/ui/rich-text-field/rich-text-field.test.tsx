import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  RichTextField,
  RichTextContent,
  createRichTextValue,
  getRichTextHTML,
  getRichTextText,
  parseRichTextValue,
  type RichTextValue,
} from ".";

const example: RichTextValue = {
  version: 1,
  document: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "<Review>", marks: [{ type: "bold" }] },
        ],
      },
      {
        type: "paragraph",
        content: [{ type: "text", text: "Second paragraph" }],
      },
    ],
  },
};

afterEach(cleanup);

describe("rich text documents", () => {
  it("validates versioned JSON and exports escaped HTML and plain text", () => {
    expect(parseRichTextValue(JSON.parse(JSON.stringify(example)))).toEqual(
      example,
    );
    expect(getRichTextText(example)).toBe("<Review>\nSecond paragraph");
    expect(getRichTextHTML(example)).toContain(
      "<strong>&lt;Review&gt;</strong>",
    );
    expect(parseRichTextValue(createRichTextValue())).toEqual(
      createRichTextValue(),
    );
  });

  it("round-trips math and highlighted code through JSON, static HTML and the read-only renderer", () => {
    const value: RichTextValue = {
      version: 1,
      document: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "inlineMath", attrs: { latex: "x^2" } }],
          },
          { type: "blockMath", attrs: { latex: "y=x^2" } },
          {
            type: "codeBlock",
            attrs: { language: "javascript" },
            content: [{ type: "text", text: "const tag = '<b>';" }],
          },
        ],
      },
    };
    expect(parseRichTextValue(JSON.parse(JSON.stringify(value)))).toEqual(
      value,
    );
    expect(getRichTextText(value)).toContain("x^2");
    const { container } = render(<RichTextContent value={value} />);
    const html = document.createElement("div");
    html.innerHTML = getRichTextHTML(value)!;
    for (const output of [html, container]) {
      expect(output.querySelectorAll(".katex")).toHaveLength(2);
      expect(output.querySelector(".katex-display")).toBeTruthy();
      expect(output.querySelector(".hljs-keyword")).toHaveTextContent("const");
      expect(output.querySelector("code")).toHaveTextContent(
        "const tag = '<b>';",
      );
      expect(output.querySelector("code b")).toBeNull();
    }
    expect(
      parseRichTextValue({
        version: 1,
        document: {
          type: "doc",
          content: [{ type: "blockMath", attrs: { latex: 42 } }],
        },
      }),
    ).toBeNull();
  });

  it("preserves independent size and color marks and rejects unknown style values", () => {
    const styled = (size: string, color: string): RichTextValue => ({
      version: 1,
      document: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "Styled",
                marks: [
                  { type: "fontSize", attrs: { value: size } },
                  { type: "textColor", attrs: { value: color } },
                ],
              },
            ],
          },
        ],
      },
    });
    for (const color of ["accent", "#13579b"]) {
      const value = styled("large", color);
      expect(parseRichTextValue(value)).toEqual(value);
      const { container, unmount } = render(<RichTextContent value={value} />);
      const html = document.createElement("div");
      html.innerHTML = getRichTextHTML(value)!;
      for (const output of [html, container]) {
        expect(output.querySelector('[data-font-size="large"]')).toHaveStyle({
          fontSize: "1.25rem",
        });
        expect(
          output.querySelector(`[data-text-color="${color}"]`),
        ).toHaveTextContent("Styled");
      }
      unmount();
    }
    expect(parseRichTextValue(styled("unknown", "accent"))).toBeNull();
    expect(
      parseRichTextValue(styled("large", "inherit; display:none")),
    ).toBeNull();
  });

  it("rejects unknown versions and invalid document structure", () => {
    expect(parseRichTextValue({ ...example, version: 2 })).toBeNull();
    expect(
      getRichTextHTML({
        ...example,
        document: {
          type: "doc",
          content: [
            { type: "codeBlock", attrs: { language: { toString: "invalid" } } },
          ],
        },
      }),
    ).toBeNull();
    expect(
      parseRichTextValue({
        ...example,
        document: { type: "doc", content: [{ type: "unknown" }] },
      }),
    ).toBeNull();
    expect(
      parseRichTextValue({
        ...example,
        document: {
          type: "doc",
          content: [{ type: "text", text: "No block" }],
        },
      }),
    ).toBeNull();
  });

  it("rejects unsafe links and retains supported relative links", () => {
    function documentWithLink(href: string): RichTextValue {
      return {
        version: 1,
        document: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "Docs",
                  marks: [{ type: "link", attrs: { href } }],
                },
              ],
            },
          ],
        },
      };
    }

    expect(getRichTextHTML(documentWithLink("javascript:alert(1)"))).toBeNull();
    expect(
      getRichTextHTML(documentWithLink("java\tscript:alert(1)")),
    ).toBeNull();
    expect(getRichTextHTML(documentWithLink("/docs"))).toContain(
      'href="/docs"',
    );
  });
});

describe("rich text field", () => {
  it("renders saved formatting and exposes a labeled textbox with the requested toolbar", async () => {
    const { rerender } = render(
      <RichTextField
        label="Description"
        required
        description="Add reproduction details"
        defaultValue={example}
        toolbar={["italic", "bold"]}
      />,
    );
    const editor = await screen.findByRole("textbox", { name: "Description" });
    expect(editor).toHaveAttribute("aria-required", "true");
    expect(editor).toHaveAccessibleDescription("Add reproduction details");
    expect(editor.querySelector("strong")).toHaveTextContent("<Review>");
    expect(
      screen
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Italic", "Bold"]);
    const onValueChange = vi.fn();
    rerender(
      <RichTextField
        label="Description"
        defaultValue={example}
        toolbar="full"
        onValueChange={onValueChange}
      />,
    );
    const style = screen.getByRole("combobox", { name: "Heading style" });
    for (const level of [1, 2, 3, 4, 5, 6]) {
      fireEvent.change(style, { target: { value: String(level) } });
      expect(editor.querySelector(`h${level}`)).toHaveTextContent("<Review>");
      expect(getRichTextHTML(onValueChange.mock.lastCall?.[0])).toContain(
        `<h${level}>`,
      );
    }
    fireEvent.change(style, { target: { value: "paragraph" } });
    expect(editor.querySelector("p")).toHaveTextContent("<Review>");
  });

  it("loads external value changes without emitting edits and supports read-only mode", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <RichTextField
        label="Description"
        value={example}
        onValueChange={onValueChange}
      />,
    );
    const editor = await screen.findByRole("textbox", { name: "Description" });
    expect(screen.getByRole("button", { name: "Bold" })).toBeEnabled();
    rerender(
      <RichTextField
        label="Description"
        value={createRichTextValue()}
        onValueChange={onValueChange}
        readOnly
      />,
    );
    expect(editor).toHaveAttribute("contenteditable", "false");
    expect(editor).toHaveAttribute("aria-readonly", "true");
    expect(editor).not.toHaveTextContent("<Review>");
    expect(
      screen.queryByRole("group", { name: "Text formatting" }),
    ).not.toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("renders saved text without an editor and shows a fallback for an invalid value", () => {
    const { rerender } = render(<RichTextContent value={example} />);
    expect(screen.getByText("<Review>").tagName).toBe("STRONG");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    rerender(
      <RichTextContent
        value={{ ...example, document: { type: "doc", content: [] } }}
        fallback="Unavailable"
      />,
    );
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
  });
});
