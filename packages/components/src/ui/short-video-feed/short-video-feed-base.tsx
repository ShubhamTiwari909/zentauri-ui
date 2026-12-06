"use client";

import { useEffect, useRef, useState } from "react";
import {
  zuiShortVideoFeedButton,
  zuiShortVideoFeedCaption,
  zuiShortVideoFeedViewport,
} from "../../design-system/short-video-feed";
import { useIsomorphicLayoutEffect } from "../../hooks/useIsomorphicLayoutEffect";
import { usePageVisibility } from "../../hooks/usePageVisibility";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { cn } from "../../lib/utils";
import type { ShortVideoFeedItem, ShortVideoFeedProps } from "./types";
import { shortVideoFeedVariants } from "./variants";

export function ShortVideoFeed({
  items,
  label = "Short videos",
  autoPlay = false,
  height = 480,
  onActiveItemChange,
  className,
}: ShortVideoFeedProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const anchor = useRef({ id: items[0]?.id, index: 0, height });
  const [activeId, setActiveId] = useState(items[0]?.id);
  const [visible, setVisible] = useState(false);
  const visibility = usePageVisibility();
  const reducedMotion = usePrefersReducedMotion();
  const found = items.findIndex(({ id }) => id === activeId);
  const index = Math.max(0, found);
  const currentId = items[index]?.id;
  const canPlay = visible && visibility === "visible";
  const hasItems = items.length > 0;

  useIsomorphicLayoutEffect(() => {
    const previous = anchor.current;
    if (
      previous.id !== currentId ||
      previous.index !== index ||
      previous.height !== height
    ) {
      const element = viewport.current;
      if (element) element.scrollTop = index * element.clientHeight;
      anchor.current = { id: currentId, index, height };
    }
    if (activeId !== currentId && found < 0) {
      setActiveId(currentId);
      if (
        previous.id !== undefined &&
        currentId !== undefined &&
        previous.id !== currentId
      ) {
        onActiveItemChange?.(currentId);
      }
    }
  }, [activeId, currentId, found, height, index, onActiveItemChange]);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(
          Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.5),
        );
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasItems]);

  function setActive(next: number) {
    const item = items[next];
    if (!item || item.id === anchor.current.id) return;
    anchor.current = { id: item.id, index: next, height };
    setActiveId(item.id);
    onActiveItemChange?.(item.id);
  }

  function goTo(next: number) {
    const element = viewport.current;
    const target = element?.children[next];
    if (!element || !target) return;
    element.scrollTop +=
      target.getBoundingClientRect().top - element.getBoundingClientRect().top;
    setActive(next);
  }

  if (!hasItems) return null;

  return (
    <section
      aria-label={label}
      data-slot="short-video-feed"
      className={cn(shortVideoFeedVariants(), className)}
    >
      <div
        ref={viewport}
        className={zuiShortVideoFeedViewport}
        aria-label="Video clips"
        role="group"
        style={{ height }}
        tabIndex={0}
        onScroll={(event) => {
          const element = event.currentTarget;
          if (element.clientHeight > 0)
            setActive(
              Math.min(
                items.length - 1,
                Math.round(element.scrollTop / element.clientHeight),
              ),
            );
        }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            goTo(index + (event.key === "ArrowDown" ? 1 : -1));
          }
        }}
      >
        {items.map((item, position) => (
          <VideoSlide
            key={item.id}
            item={item}
            active={position === index}
            canPlay={canPlay && position === index}
            autoPlay={autoPlay && !reducedMotion}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className={zuiShortVideoFeedButton}
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
        >
          Previous video
        </button>
        <span aria-live="polite" className="text-sm">
          {index + 1} / {items.length}
        </span>
        <button
          type="button"
          className={zuiShortVideoFeedButton}
          onClick={() => goTo(index + 1)}
          disabled={index === items.length - 1}
        >
          Next video
        </button>
      </div>
    </section>
  );
}

function VideoSlide({
  item,
  active,
  canPlay,
  autoPlay,
}: {
  item: ShortVideoFeedItem;
  active: boolean;
  canPlay: boolean;
  autoPlay: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (!canPlay) {
      if (!element.paused) element.pause();
    } else if (autoPlay) {
      element.muted = true;
      void element.play().catch(() => {});
    }
    return () => {
      if (!element.paused) element.pause();
    };
  }, [autoPlay, canPlay, item.src]);

  return (
    <article
      inert={!active}
      aria-label={item.title}
      className="grid h-full snap-start grid-rows-[minmax(0,1fr)_auto]"
    >
      <video
        ref={video}
        src={item.src}
        poster={item.poster}
        aria-label={item.title}
        preload={active ? "metadata" : "none"}
        playsInline
        controls={active}
        className="size-full object-contain"
      >
        {item.captions && (
          <track
            kind="captions"
            src={item.captions.src}
            srcLang={item.captions.language}
            label={item.captions.label}
          />
        )}
      </video>
      <div className={zuiShortVideoFeedCaption}>
        <div className="min-w-0">
          <p className="font-semibold">{item.title}</p>
          {item.caption}
        </div>
        {item.actions}
      </div>
    </article>
  );
}
