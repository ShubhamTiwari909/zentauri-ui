"use client";

import { useCallback, useRef, useState, type UIEventHandler } from "react";

import { useIsomorphicLayoutEffect } from "../useIsomorphicLayoutEffect";
import { useResizeObserver } from "../useResizeObserver";

export type UseScrollAnchorOptions = {
  follow?: boolean;
  threshold?: number;
  /** Change this when entries update, even when ResizeObserver is unavailable. */
  changeKey?: unknown;
};

export function useScrollAnchor<T extends HTMLElement = HTMLDivElement>({
  follow = true,
  threshold = 32,
  changeKey,
}: UseScrollAnchorOptions = {}) {
  const viewportRef = useRef<T>(null);
  const atBottom = useRef(true);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [contentRef, size] = useResizeObserver<HTMLElement>({
    enabled: follow,
  });

  const updatePosition = useCallback((next: boolean) => {
    atBottom.current = next;
    setIsAtBottom(next);
  }, []);

  const onScroll: UIEventHandler<T> = useCallback(
    (event) => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
      updatePosition(
        scrollHeight - scrollTop - clientHeight <= Math.max(0, threshold),
      );
    },
    [threshold, updatePosition],
  );

  const setScrollPosition = useCallback(() => {
    const viewport = viewportRef.current;
    if (viewport) viewport.scrollTop = viewport.scrollHeight;
  }, []);

  const scrollToBottom = useCallback(() => {
    setScrollPosition();
    updatePosition(true);
  }, [setScrollPosition, updatePosition]);

  useIsomorphicLayoutEffect(() => {
    if (follow && atBottom.current) setScrollPosition();
  }, [changeKey, follow, setScrollPosition, size?.height]);

  return { viewportRef, contentRef, onScroll, isAtBottom, scrollToBottom };
}
