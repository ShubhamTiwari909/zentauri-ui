"use client";

import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { cn } from "../../lib/utils";
import type { TimelineScrubberProps } from "./types";
import {
  timelineScrubberPreviewVariants,
  timelineScrubberTrackVariants,
  timelineScrubberVariants,
} from "./variants";

function clock(value: number) {
  const total = Math.floor(value);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function TimelineScrubberBase({
  appearance = "default",
  duration,
  value,
  onSeek,
  label = "Seek",
  step = 1,
  chapters = [],
  formatTime = clock,
  renderPreview,
  className,
  ...props
}: TimelineScrubberProps) {
  const listId = useId();
  const [hover, setHover] = useState<number | null>(null);
  const [draft, setDraft] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const pointer = useRef<number | null>(null);
  const max = Number.isFinite(duration) ? Math.max(0, duration) : 0;
  const stepSize =
    Number.isFinite(step) && step > 0 ? Math.min(step, max || step) : 1;
  const current = Math.min(
    max,
    Math.max(0, Number.isFinite(value) ? value : 0),
  );
  const visibleChapters = chapters
    .filter(({ time }) => time >= 0 && time <= max)
    .sort((a, b) => a.time - b.time);
  const preview = draft ?? hover ?? (focused ? current : null);
  const chapter =
    preview === null
      ? undefined
      : visibleChapters.filter(({ time }) => time <= preview).at(-1);
  const position = preview !== null && max > 0 ? (preview / max) * 100 : 0;

  function pointerTime(event: PointerEvent<HTMLInputElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (bounds.width <= 0) return current;
    const offset = Math.min(
      1,
      Math.max(0, (event.clientX - bounds.left) / bounds.width),
    );
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const raw = (rtl ? 1 - offset : offset) * max;
    return Number(
      (
        Math.min(Math.floor(max / stepSize), Math.round(raw / stepSize)) *
        stepSize
      ).toPrecision(12),
    );
  }

  function endScrub() {
    pointer.current = null;
    setDraft(null);
  }

  return (
    <div
      {...props}
      className={cn(
        timelineScrubberVariants({ appearance: appearance ?? "default" }),
        className,
      )}
      data-slot="timeline-scrubber"
      data-appearance={appearance ?? "default"}
    >
      {preview !== null && max > 0 && (
        <div
          aria-hidden="true"
          className={timelineScrubberPreviewVariants()}
          style={
            {
              insetInlineStart: `${position}%`,
              "--scrubber-preview-position": `${position}%`,
            } as CSSProperties
          }
        >
          {renderPreview
            ? renderPreview(preview, chapter)
            : [formatTime(preview), chapter?.label].filter(Boolean).join(" · ")}
        </div>
      )}
      <input
        type="range"
        className={timelineScrubberTrackVariants()}
        aria-label={label}
        aria-valuetext={formatTime(draft ?? current)}
        min={0}
        max={max}
        step={stepSize}
        disabled={max === 0}
        value={draft ?? current}
        list={visibleChapters.length ? listId : undefined}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          endScrub();
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || max === 0) return;
          event.preventDefault();
          event.currentTarget.focus();
          pointer.current = event.pointerId;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          setDraft(pointerTime(event));
        }}
        onPointerMove={(event) => {
          if (pointer.current === event.pointerId) setDraft(pointerTime(event));
          else if (event.pointerType !== "touch") setHover(pointerTime(event));
        }}
        onPointerLeave={() => setHover(null)}
        onPointerUp={(event) => {
          if (pointer.current !== event.pointerId) return;
          const next = pointerTime(event);
          endScrub();
          setHover(event.pointerType === "touch" ? null : next);
          onSeek(next);
        }}
        onPointerCancel={(event) => {
          if (pointer.current === event.pointerId) endScrub();
        }}
        onLostPointerCapture={(event) => {
          if (pointer.current === event.pointerId) endScrub();
        }}
        onChange={(event) => {
          if (pointer.current === null)
            onSeek(event.currentTarget.valueAsNumber);
          setHover(null);
        }}
      />
      {!!visibleChapters.length && (
        <datalist id={listId}>
          {visibleChapters.map(({ time, label }, index) => (
            <option key={index} value={time} label={label} />
          ))}
        </datalist>
      )}
    </div>
  );
}
