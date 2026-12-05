"use client";

import { cn } from "../../lib/utils";
import { useMemo } from "react";
import { usePointerSurface } from "../../hooks/useMotionSurface";
import {
  zuiFollowTextLetter,
  zuiFollowTextText,
} from "../../design-system/follow-text";
import type { FollowTextProps } from "./types";
import { followTextVariants } from "./variants";

export function FollowText({
  as: Text = "span",
  children,
  point,
  textClassName,
  className,
  style,
  tabIndex,
  onPointerDown,
  onPointerMove,
  onKeyDown,
  "aria-label": label,
  ...props
}: FollowTextProps) {
  const surface = usePointerSurface(point);
  const letters = useMemo(() => {
    // Keep long passages as ordinary text and preserve Unicode graphemes.
    if (children.length > 512) return null;
    const parts =
      typeof Intl.Segmenter === "function"
        ? Array.from(
            new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
              children,
            ),
            ({ segment }) => segment,
          )
        : Array.from(children);
    return parts.length <= 120 ? parts : null;
  }, [children]);

  return (
    <div
      role="group"
      aria-label={
        label ?? (props["aria-labelledby"] ? undefined : "Follow text")
      }
      tabIndex={tabIndex ?? 0}
      data-slot="follow-text"
      {...props}
      ref={surface.ref}
      className={cn(followTextVariants(), className)}
      style={{ ...style, ...surface.style }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!event.defaultPrevented) surface.onPointerDown(event);
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (!event.defaultPrevented) surface.onPointerMove(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) surface.onKeyDown(event);
      }}
    >
      <Text data-slot="text" className={cn(zuiFollowTextText, textClassName)}>
        {letters ? (
          <>
            <span className="sr-only">{children}</span>
            <span aria-hidden="true">
              {letters.map((letter, index) =>
                /^\s$/u.test(letter) ? (
                  letter
                ) : (
                  <span
                    key={index}
                    className={zuiFollowTextLetter}
                    style={
                      {
                        "--motion-delay": Math.min(index, 12) * 13 + "ms",
                      } as React.CSSProperties
                    }
                  >
                    {letter}
                  </span>
                ),
              )}
            </span>
          </>
        ) : (
          children
        )}
      </Text>
    </div>
  );
}
