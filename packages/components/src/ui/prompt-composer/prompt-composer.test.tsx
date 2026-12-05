import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PromptComposer, promptComposerAppearances } from ".";

describe("PromptComposer", () => {
  it("exposes 26 appearances and sends trimmed text on Enter", () => {
    const onSend = vi.fn();
    expect(promptComposerAppearances).toHaveLength(26);
    render(<PromptComposer onSend={onSend} />);
    const editor = screen.getByRole("textbox", { name: "Message" });
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    fireEvent.change(editor, { target: { value: "  Hello  " } });
    fireEvent.keyDown(editor, { key: "Enter", shiftKey: true });
    fireEvent.keyDown(editor, { key: "Enter", isComposing: true });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(editor, { key: "Enter" });
    expect(onSend).toHaveBeenCalledWith({ text: "Hello", files: [] });
  });

  it("reports picked and removed attachments and can stop a stream", () => {
    const file = new File(["notes"], "notes.txt");
    const onSend = vi.fn();
    const onStop = vi.fn();
    const onFilesChange = vi.fn();
    const { rerender } = render(
      <PromptComposer onSend={onSend} onFilesChange={onFilesChange} />,
    );
    fireEvent.change(screen.getByLabelText("File attachments"), {
      target: { files: [file] },
    });
    expect(onFilesChange).toHaveBeenCalledWith([file]);

    rerender(
      <PromptComposer
        onSend={onSend}
        files={[file]}
        onFilesChange={onFilesChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledWith({ text: "", files: [file] });
    fireEvent.click(screen.getByRole("button", { name: "Remove notes.txt" }));
    expect(onFilesChange).toHaveBeenLastCalledWith([]);

    rerender(
      <PromptComposer status="streaming" onSend={onSend} onStop={onStop} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(onStop).toHaveBeenCalledOnce();
  });
});
