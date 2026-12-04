"use client";

import { useId, useRef, type FormEvent, type KeyboardEvent } from "react";

import { zuiPromptComposerFocus } from "../../design-system/prompt-composer";
import { useControllableState } from "../../hooks/useControllableState";
import { cn } from "../../lib/utils";
import { Button } from "../buttons";
import type { PromptComposerProps } from "./types";
import { promptComposerVariants } from "./variants";

const noFiles: readonly File[] = [];

export function PromptComposerBase({
  label = "Message",
  placeholder,
  value,
  defaultValue = "",
  onValueChange,
  files = noFiles,
  onFilesChange,
  accept,
  disabled = false,
  status = "idle",
  onSend,
  onStop,
  appearance,
  className,
}: PromptComposerProps) {
  const editorId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [text, setText] = useControllableState({
    value,
    defaultValue,
    onChange: onValueChange,
  });
  const canSend =
    !disabled && status === "idle" && Boolean(text.trim() || files.length);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canSend) onSend({ text: text.trim(), files: [...files] });
  }

  function handleEditorKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if (canSend) event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form
      data-slot="prompt-composer"
      data-status={status}
      className={cn(promptComposerVariants({ appearance }), className)}
      onSubmit={handleSubmit}
    >
      <label htmlFor={editorId} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <textarea
        id={editorId}
        rows={2}
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => setText(event.currentTarget.value)}
        onKeyDown={handleEditorKey}
        className={cn(
          "block max-h-48 min-h-16 w-full resize-y field-sizing-content rounded-md border border-current/65 bg-transparent dark:border-current/25 px-3 py-2 text-base placeholder:text-current placeholder:opacity-90",
          zuiPromptComposerFocus,
        )}
      />
      {files.length > 0 && (
        <ul aria-label="Attachments" className="mt-3 flex flex-wrap gap-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.lastModified}-${index}`}
              className="flex max-w-full items-center gap-2 rounded-md border border-current/20 px-2 text-sm"
            >
              <span className="min-w-0 truncate">{file.name}</span>
              {onFilesChange && (
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  disabled={disabled}
                  className={cn(
                    "shrink-0 rounded px-1.5 py-1 disabled:opacity-60",
                    zuiPromptComposerFocus,
                  )}
                  onClick={() =>
                    onFilesChange(
                      files.filter((_, position) => position !== index),
                    )
                  }
                >
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        {onFilesChange && (
          <>
            <input
              ref={fileInput}
              type="file"
              aria-label="File attachments"
              multiple
              hidden
              accept={accept}
              disabled={disabled}
              onChange={(event) => {
                const input = event.currentTarget;
                const picked = Array.from(input.files ?? []);
                input.value = "";
                if (picked.length) onFilesChange([...files, ...picked]);
              }}
            />
            <Button
              type="button"
              size="sm"
              appearance="outline"
              disabled={disabled}
              onClick={() => fileInput.current?.click()}
            >
              Attach files
            </Button>
          </>
        )}
        {status === "streaming" && onStop ? (
          <Button type="button" size="sm" disabled={disabled} onClick={onStop}>
            Stop
          </Button>
        ) : (
          <Button type="submit" size="sm" disabled={!canSend}>
            {status === "submitting" ? "Sending…" : "Send"}
          </Button>
        )}
      </div>
    </form>
  );
}
