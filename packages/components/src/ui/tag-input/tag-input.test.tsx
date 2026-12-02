import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TagInput, type TagInputProps } from "./index";

describe("TagInput", () => {
  it("adds a mixed paste in order and keeps rejected values editable", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TagInput
        label="Email addresses"
        appearance="teal"
        defaultValue={["first@example.com"]}
        getTagKey={(tag) => tag.toLowerCase()}
        validateTag={(tag) =>
          tag.includes("@") ? undefined : "Enter a valid email address."
        }
        onValueChange={onValueChange}
      />,
    );
    const editor = screen.getByRole("textbox", { name: "Email addresses" });
    await user.click(editor);
    await user.paste(
      "alex@example.com,\r\nwrong-address; sam@example.com\nALEX@example.com",
    );

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith([
      "first@example.com",
      "alex@example.com",
      "sam@example.com",
    ]);
    const tags = screen.getByRole("list", { name: "Added tags" });
    expect(within(tags).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Added 2 tags. Skipped 1 duplicate tag.",
    );
    expect(screen.getByRole("alert")).toHaveTextContent("wrong-address");
    expect(editor).toHaveValue("wrong-address");
    expect(editor).toHaveAttribute("aria-invalid", "true");

    await user.clear(editor);
    await user.type(editor, "wrong@example.com{Enter}");
    expect(editor).toHaveValue("");
    expect(editor).not.toHaveAttribute("aria-invalid");
    expect(
      screen.getByRole("button", { name: "Remove wrong@example.com" }),
    ).toBeInTheDocument();
  });

  it("handles typed delimiters, IME composition, and keyboard removal without submitting the form", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <TagInput label="Labels" />
      </form>,
    );
    const editor = screen.getByRole("textbox", { name: "Labels" });

    await user.type(editor, "first tag,second;");
    await user.type(editor, "日本語");
    fireEvent.keyDown(editor, { key: "Enter", isComposing: true });
    expect(editor).toHaveValue("日本語");
    await user.keyboard("{Enter}");
    expect(
      screen.getByRole("button", { name: "Remove 日本語" }),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    await user.keyboard("{Backspace}");
    expect(
      screen.queryByRole("button", { name: "Remove 日本語" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove second" }));
    expect(editor).toHaveFocus();
    expect(
      screen.getByRole("button", { name: "Remove first tag" }),
    ).toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("replaces the selected draft text on paste and accepts a single value", async () => {
    const user = userEvent.setup();
    render(<TagInput label="Labels" />);
    const editor = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Labels",
    });
    await user.type(editor, "project draft");
    editor.setSelectionRange(8, 13);
    await user.paste("ready");

    expect(
      screen.getByRole("button", { name: "Remove project ready" }),
    ).toBeInTheDocument();
    expect(editor).toHaveValue("");
  });

  it("updates through the controlled callback and submits each committed value under the same name", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const renderField = (
      value: string[],
      options: Pick<TagInputProps, "disabled" | "readOnly"> = {},
    ) => (
      <form aria-label="Invite">
        <TagInput
          label="Recipients"
          name="recipient"
          value={value}
          onValueChange={onValueChange}
          {...options}
        />
      </form>
    );
    const { rerender } = render(renderField(["alex", "sam"]));
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Invite" });
    await user.click(screen.getByRole("button", { name: "Remove alex" }));
    expect(onValueChange).toHaveBeenCalledWith(["sam"]);
    expect(new FormData(form).getAll("recipient")).toEqual(["alex", "sam"]);

    rerender(renderField(["sam"], { readOnly: true }));
    expect(
      screen.queryByRole("button", { name: "Remove sam" }),
    ).not.toBeInTheDocument();
    expect(new FormData(form).getAll("recipient")).toEqual(["sam"]);

    rerender(renderField(["sam"], { disabled: true }));
    expect(screen.getByRole("textbox", { name: "Recipients" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove sam" })).toBeDisabled();
    expect(new FormData(form).getAll("recipient")).toEqual([]);
  });
});
