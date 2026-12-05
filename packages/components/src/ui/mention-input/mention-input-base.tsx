"use client";

import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  zuiMentionInputActive,
  zuiMentionInputAppearances,
  zuiMentionInputControl,
  zuiMentionInputFocus,
  zuiMentionInputItem,
  zuiMentionInputList,
} from "../../design-system/mention-input";
import { cn } from "../../lib/utils";
import { findMentionQuery, reconcileMentions } from "./mentions";
import type {
  MentionInputProps,
  MentionInputValue,
  MentionOption,
} from "./types";
import { mentionInputVariants } from "./variants";

const emptyDraft: MentionInputValue = { text: "", mentions: [] };
type Lookup = {
  key: string;
  options: readonly MentionOption[];
  failed?: boolean;
};
type Selection = { start: number; end: number };

export function MentionInputBase({
  appearance,
  value,
  defaultValue = emptyDraft,
  onValueChange,
  trigger = "@",
  options = [],
  loadOptions,
  debounceMs = 180,
  suggestionsLabel = "Mention suggestions",
  className,
  containerClassName,
  disabled,
  readOnly,
  rows = 3,
  onFocus,
  onBlur,
  onSelect,
  onKeyDown,
  onCompositionStart,
  onCompositionEnd,
  ref,
  ...props
}: MentionInputProps) {
  const [localDraft, setLocalDraft] = useState(defaultValue);
  const draft = value ?? localDraft;
  const [selection, setSelection] = useState<Selection>({ start: 0, end: 0 });
  const [focused, setFocused] = useState(false);
  const [composing, setComposing] = useState(false);
  const [dismissed, setDismissed] = useState<string>();
  const [highlight, setHighlight] = useState({ key: "", index: 0 });
  const [lookup, setLookup] = useState<Lookup>();
  const listId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => textareaRef.current!, []);
  const pendingCaret = useRef<{
    element: HTMLTextAreaElement;
    position: number;
    text: string;
  }>(null);
  const request =
    focused &&
    !disabled &&
    !readOnly &&
    !composing &&
    selection.start === selection.end
      ? findMentionQuery(draft.text, selection.start, trigger, draft.mentions)
      : null;
  const open = request !== null && request.key !== dismissed;
  const query = open ? request.query : undefined;
  const requestKey = open ? request.key : undefined;
  const result = lookup?.key === requestKey ? lookup : undefined;
  const matching = !open
    ? []
    : loadOptions
      ? (result?.options ?? [])
      : options.filter((option) =>
          option.label.toLowerCase().includes(request.query.toLowerCase()),
        );
  const active =
    highlight.key === requestKey
      ? Math.min(highlight.index, matching.length - 1)
      : 0;
  const activeOption = matching[active];
  const listVisible = open && matching.length > 0;
  const status = !open
    ? ""
    : loadOptions && !result
      ? "Loading suggestions…"
      : loadOptions && result?.failed
        ? "Could not load suggestions."
        : matching.length === 0
          ? "No suggestions."
          : "";

  useEffect(() => {
    if (!requestKey || query === undefined || !loadOptions) return;
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          const found = await loadOptions(query, controller.signal);
          if (!controller.signal.aborted)
            setLookup({ key: requestKey, options: found });
        } catch {
          if (!controller.signal.aborted)
            setLookup({ key: requestKey, options: [], failed: true });
        }
      },
      Math.max(0, debounceMs),
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [debounceMs, loadOptions, query, requestKey]);

  useLayoutEffect(() => {
    const pending = pendingCaret.current;
    if (pending?.text === draft.text) {
      pending.element.setSelectionRange(pending.position, pending.position);
      pendingCaret.current = null;
    }
  });

  useEffect(() => {
    if (listVisible)
      document
        .getElementById(listId + "-" + active)
        ?.scrollIntoView?.({ block: "nearest" });
  }, [active, listId, listVisible]);

  function update(next: MentionInputValue) {
    if (value === undefined) setLocalDraft(next);
    onValueChange?.(next);
  }

  function trackSelection(element: HTMLTextAreaElement) {
    setSelection({ start: element.selectionStart, end: element.selectionEnd });
  }

  function choose(option: MentionOption, element: HTMLTextAreaElement) {
    if (!open) return;
    const inserted = trigger + option.label;
    const rest = draft.text.slice(request.end);
    const join = rest && /^[\s,.:;!?)]/u.test(rest) ? "" : " ";
    const text = draft.text.slice(0, request.start) + inserted + join + rest;
    const end = request.start + inserted.length;
    const nextCaret = end + join.length;
    const shift = inserted.length + join.length - (request.end - request.start);
    const mentions = draft.mentions.flatMap((mention) => {
      if (mention.end <= request.start) return [mention];
      if (mention.start >= request.end)
        return [
          {
            ...mention,
            start: mention.start + shift,
            end: mention.end + shift,
          },
        ];
      return [];
    });
    mentions.push({ ...option, trigger, start: request.start, end });
    pendingCaret.current = { element, position: nextCaret, text };
    setSelection({ start: nextCaret, end: nextCaret });
    update({ text, mentions: mentions.sort((a, b) => a.start - b.start) });
  }

  return (
    <div
      data-slot="mention-input"
      className={cn(mentionInputVariants({ appearance }), containerClassName)}
    >
      <textarea
        {...props}
        ref={textareaRef}
        data-slot="mention-input-control"
        className={cn(
          zuiMentionInputAppearances[appearance ?? "default"],
          zuiMentionInputControl,
          zuiMentionInputFocus,
          className,
        )}
        rows={rows}
        value={draft.text}
        disabled={disabled}
        readOnly={readOnly}
        aria-autocomplete="list"
        aria-controls={listVisible ? listId : props["aria-controls"]}
        aria-activedescendant={
          listVisible && activeOption ? listId + "-" + active : undefined
        }
        onFocus={(event) => {
          onFocus?.(event);
          setFocused(true);
          setDismissed(undefined);
          trackSelection(event.currentTarget);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          setFocused(false);
        }}
        onSelect={(event) => {
          onSelect?.(event);
          trackSelection(event.currentTarget);
        }}
        onChange={(event) => {
          const text = event.currentTarget.value;
          pendingCaret.current = null;
          setDismissed(undefined);
          trackSelection(event.currentTarget);
          update({
            text,
            mentions: reconcileMentions(draft.text, text, draft.mentions),
          });
        }}
        onCompositionStart={(event) => {
          onCompositionStart?.(event);
          setComposing(true);
        }}
        onCompositionEnd={(event) => {
          onCompositionEnd?.(event);
          setComposing(false);
          trackSelection(event.currentTarget);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.nativeEvent.isComposing || !open)
            return;
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            setDismissed(request.key);
          } else if (
            matching.length > 0 &&
            (event.key === "ArrowDown" || event.key === "ArrowUp")
          ) {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            setHighlight({
              key: request.key,
              index: (active + step + matching.length) % matching.length,
            });
          } else if (event.key === "Enter" && activeOption && !event.shiftKey) {
            event.preventDefault();
            choose(activeOption, event.currentTarget);
          }
        }}
      />
      {listVisible && (
        <div
          role="listbox"
          id={listId}
          aria-label={suggestionsLabel}
          className={cn(
            zuiMentionInputAppearances[appearance ?? "default"],
            zuiMentionInputList,
          )}
        >
          {matching.map((option, index) => (
            <div
              key={option.id}
              id={listId + "-" + index}
              role="option"
              aria-selected={active === index}
              className={cn(
                zuiMentionInputItem,
                active === index && zuiMentionInputActive,
              )}
              onPointerMove={() => setHighlight({ key: request.key, index })}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                if (textareaRef.current) choose(option, textareaRef.current);
              }}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
      <p
        role="status"
        className={
          status && open
            ? cn(
                zuiMentionInputAppearances[appearance ?? "default"],
                zuiMentionInputList,
                "text-sm",
              )
            : "sr-only"
        }
      >
        {status}
      </p>
    </div>
  );
}
