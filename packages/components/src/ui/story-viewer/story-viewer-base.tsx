"use client";

import { useEffect, useRef, useState } from "react";
import {
  zuiStoryViewerButton,
  zuiStoryViewerFill,
  zuiStoryViewerTrack,
} from "../../design-system/story-viewer";
import { useControllableState } from "../../hooks/useControllableState";
import { usePageVisibility } from "../../hooks/usePageVisibility";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { cn } from "../../lib/utils";
import type { StoryViewerProps } from "./types";
import { storyViewerVariants } from "./variants";

export function StoryViewer({
  items,
  label = "Story viewer",
  autoPlay = false,
  activeIndex: controlledIndex,
  defaultActiveIndex = 0,
  onActiveIndexChange,
  onComplete,
  className,
}: StoryViewerProps) {
  const [index, setIndex] = useControllableState({
    value: controlledIndex,
    defaultValue: defaultActiveIndex,
    onChange: onActiveIndexChange,
  });
  const [playing, setPlaying] = useState<boolean | null>(null);
  const [replay, setReplay] = useState(0);
  const [completedKey, setCompletedKey] = useState<string>();
  const prefersReducedMotion = usePrefersReducedMotion();
  const activeIndex = Math.min(
    items.length - 1,
    Math.max(0, Number.isFinite(index) ? Math.trunc(index) : 0),
  );
  const isPlaying = playing ?? (autoPlay && !prefersReducedMotion);

  if (!items[activeIndex]) return null;
  const item = items[activeIndex];
  const duration =
    item.durationMs && item.durationMs > 0 && Number.isFinite(item.durationMs)
      ? item.durationMs
      : 5000;
  const playbackKey = JSON.stringify([activeIndex, item.id, duration, replay]);
  const hasNext = activeIndex < items.length - 1;
  const finished = completedKey === playbackKey;

  function navigate(next: number) {
    setCompletedKey(undefined);
    setIndex(next);
  }

  function advance() {
    setCompletedKey(playbackKey);
    if (hasNext) setIndex(activeIndex + 1);
    else onComplete?.();
  }

  function togglePlayback() {
    if (!finished) {
      setPlaying(!isPlaying);
      return;
    }
    if (!hasNext && activeIndex !== 0) setIndex(0);
    setReplay((value) => value + 1);
    setPlaying(true);
  }

  return (
    <section
      aria-label={label}
      data-slot="story-viewer"
      className={cn(storyViewerVariants(), className)}
    >
      <p
        aria-live={isPlaying ? "off" : "polite"}
        className="px-1 text-sm font-medium"
      >
        {activeIndex + 1} / {items.length} · {item.label}
      </p>
      <StoryPlayback
        key={playbackKey}
        items={items}
        index={activeIndex}
        duration={duration}
        playing={isPlaying}
        onEnd={advance}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className={zuiStoryViewerButton}
          disabled={activeIndex === 0}
          onClick={() => navigate(activeIndex - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className={zuiStoryViewerButton}
          onClick={togglePlayback}
        >
          {finished ? "Replay" : isPlaying ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          className={zuiStoryViewerButton}
          disabled={!hasNext}
          onClick={() => navigate(activeIndex + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}

function StoryPlayback({
  items,
  index,
  duration,
  playing,
  onEnd,
}: Pick<StoryViewerProps, "items"> & {
  index: number;
  duration: number;
  playing: boolean;
  onEnd: () => void;
}) {
  const item = items[index]!;
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const finished = elapsed >= duration;
  const visibility = usePageVisibility();
  const paused = !playing || finished || visibility !== "visible";
  const endCallback = useRef(onEnd);
  endCallback.current = onEnd;

  useEffect(() => {
    if (paused) return;
    const start = performance.now() - elapsedRef.current;
    const timer = window.setInterval(
      () => {
        const next = Math.min(duration, performance.now() - start);
        elapsedRef.current = next;
        setElapsed(next);
        if (next === duration) {
          window.clearInterval(timer);
          endCallback.current();
        }
      },
      Math.min(50, duration),
    );
    return () => window.clearInterval(timer);
  }, [duration, paused]);

  return (
    <>
      <div aria-hidden="true" className="order-first flex gap-1">
        {items.map(({ id }, position) => (
          <span key={id} className={zuiStoryViewerTrack}>
            <span
              className={zuiStoryViewerFill}
              style={{
                width: `${position < index ? 100 : position === index ? (elapsed / duration) * 100 : 0}%`,
              }}
            />
          </span>
        ))}
      </div>
      <div
        data-slot="story-content"
        className="min-w-0 overflow-hidden rounded-xl"
      >
        {typeof item.content === "function"
          ? item.content({ paused })
          : item.content}
      </div>
    </>
  );
}
