"use client";

import { useId, useRef, useState } from "react";

import {
  zuiTagInputAction,
  zuiTagInputChip,
  zuiTagInputEditor,
  zuiTagInputError,
} from "../../design-system/tag-input";
import { useControllableState } from "../../hooks/useControllableState";
import { cn } from "../../lib/utils";
import type { TagInputProps } from "./types";
import { tagInputVariants } from "./variants";

const emptyTags: readonly string[] = [];

type Rejection = { tag: string; message: string };

export function TagInputBase({
  label,
  description,
  id,
  name,
  placeholder,
  inputMode,
  autoComplete,
  disabled,
  readOnly,
  value,
  defaultValue = emptyTags,
  onValueChange,
  validateTag,
  getTagKey = (tag) => tag.trim(),
  appearance,
  className,
}: TagInputProps) {
  const generatedId = useId();
  const editorId = id ?? generatedId;
  const descriptionId = `${editorId}-description`;
  const errorId = `${editorId}-errors`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [tags, setTags] = useControllableState({
    value,
    defaultValue,
    onChange: onValueChange,
  });
  const [draft, setDraft] = useState("");
  const [rejected, setRejected] = useState<Rejection[]>([]);
  const [status, setStatus] = useState("");

  function commit(text: string) {
    const keys = new Set(tags.map(getTagKey));
    const added: string[] = [];
    const errors: Rejection[] = [];
    let duplicates = 0;

    for (const part of text.split(/[,;\r\n]+/)) {
      const tag = part.trim();
      if (!tag) continue;

      const key = getTagKey(tag);
      if (keys.has(key)) {
        duplicates += 1;
        continue;
      }

      const message = validateTag?.(tag);
      if (message) {
        errors.push({ tag, message });
        continue;
      }

      keys.add(key);
      added.push(tag);
    }

    if (added.length > 0) setTags([...tags, ...added]);
    setRejected(errors);
    setDraft(errors.map(({ tag }) => tag).join(", "));
    setStatus(
      [
        added.length > 0 &&
          `Added ${added.length} ${added.length === 1 ? "tag" : "tags"}.`,
        duplicates > 0 &&
          `Skipped ${duplicates} duplicate ${duplicates === 1 ? "tag" : "tags"}.`,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  function remove(index: number) {
    inputRef.current?.focus();
    setTags(tags.filter((_, position) => position !== index));
    setStatus(`Removed ${tags[index]}.`);
  }

  const editable = !disabled && !readOnly;
  const describedBy = [
    description ? descriptionId : undefined,
    rejected.length > 0 ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div data-slot="tag-input" className={cn("space-y-2", className)}>
      <label htmlFor={editorId} className="block text-sm font-medium">
        {label}
      </label>
      {description && (
        <p id={descriptionId} className="text-sm">
          {description}
        </p>
      )}
      <div
        data-slot="tag-input-control"
        className={cn(
          tagInputVariants({ appearance: appearance ?? "default" }),
          disabled && "opacity-65",
        )}
      >
        {tags.length > 0 && (
          <ul
            aria-label="Added tags"
            role="list"
            className="mb-1 flex flex-wrap gap-1.5"
          >
            {tags.map((tag, index) => (
              <li key={`${index}:${tag}`} className={zuiTagInputChip}>
                <span className="min-w-0 wrap-anywhere">{tag}</span>
                {!readOnly && (
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Remove ${tag}`}
                    className={cn(zuiTagInputAction, "size-8 p-0")}
                    onClick={() => remove(index)}
                  >
                    <svg
                      aria-hidden="true"
                      width="14"
                      height="14"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    >
                      <path d="m4 4 8 8M12 4l-8 8" />
                    </svg>
                  </button>
                )}
                {name && (
                  <input
                    type="hidden"
                    name={name}
                    value={tag}
                    disabled={disabled}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="flex min-w-0 items-center gap-2">
          <input
            ref={inputRef}
            id={editorId}
            type="text"
            value={draft}
            disabled={disabled}
            readOnly={readOnly}
            inputMode={inputMode}
            autoComplete={autoComplete}
            placeholder={placeholder}
            aria-invalid={rejected.length > 0 || undefined}
            aria-describedby={describedBy || undefined}
            className={zuiTagInputEditor}
            onChange={(event) => {
              setDraft(event.target.value);
              if (rejected.length > 0) setRejected([]);
            }}
            onKeyDown={(event) => {
              if (
                !editable ||
                event.nativeEvent.isComposing ||
                event.keyCode === 229
              )
                return;

              if (
                event.key === "," ||
                event.key === ";" ||
                (event.key === "Enter" && draft.trim())
              ) {
                event.preventDefault();
                commit(draft);
              }

              if (event.key === "Backspace" && !draft && tags.length > 0) {
                event.preventDefault();
                remove(tags.length - 1);
              }
            }}
            onPaste={(event) => {
              if (!editable) return;
              const text = event.clipboardData.getData("text/plain");
              if (!text.trim()) return;

              event.preventDefault();
              const { selectionStart, selectionEnd } = event.currentTarget;
              commit(
                draft.slice(0, selectionStart ?? draft.length) +
                  text +
                  draft.slice(selectionEnd ?? draft.length),
              );
            }}
          />
          {!readOnly && (
            <button
              type="button"
              disabled={disabled || !draft.trim()}
              className={cn(
                zuiTagInputAction,
                "min-h-9 border border-current/30",
              )}
              onClick={() => {
                commit(draft);
                inputRef.current?.focus();
              }}
            >
              Add
            </button>
          )}
        </div>
      </div>
      {rejected.length > 0 && (
        <div id={errorId} role="alert" className={zuiTagInputError}>
          <ul className="space-y-1">
            {rejected.map(({ tag, message }, index) => (
              <li key={`${index}:${tag}`} className="wrap-anywhere">
                <strong>{tag}</strong> · {message}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  );
}
