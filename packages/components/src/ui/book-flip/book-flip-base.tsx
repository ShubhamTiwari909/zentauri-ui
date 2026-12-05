"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils";
import { clamp, motionAllowed } from "../../hooks/useMotionSurface";
import {
  zuiBookFlipBook,
  zuiBookFlipControl,
  zuiBookFlipPage,
} from "../../design-system/book-flip";
import type { BookFlipProps } from "./types";
import { bookFlipVariants } from "./variants";

export function BookFlip({
  pages,
  page,
  defaultPage = 0,
  onPageChange,
  leftPage,
  rightPage,
  bookClassName,
  pageClassName,
  hideControls,
  previousLabel = "Previous page",
  nextLabel = "Next page",
  formatPageStatus = (current, total) => `Page ${current} of ${total}`,
  className,
  onKeyDown,
  ...props
}: BookFlipProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultPage);
  const current = Math.trunc(
    clamp(page ?? uncontrolled, Math.max(0, pages.length - 1)),
  );
  const spread = leftPage !== undefined || rightPage !== undefined;
  const turned = current % 2 === 1;
  const leaf = useRef<HTMLDivElement>(null);
  const previous = useRef(current);
  const pageClasses = cn(zuiBookFlipPage, pageClassName);

  useEffect(() => {
    const before = previous.current;
    previous.current = current;
    if (spread || before === current || !motionAllowed()) return;
    const animation = leaf.current?.animate?.(
      [
        { transform: `rotateY(${current > before ? -75 : 75}deg)` },
        { transform: "none" },
      ],
      { duration: 450, easing: "cubic-bezier(.3,.67,.29,1)" },
    );
    return () => animation?.cancel();
  }, [current, spread]);

  function turn(index: number) {
    if (index < 0 || index >= pages.length || index === current) return;
    if (page === undefined) setUncontrolled(index);
    onPageChange?.(index);
  }

  return (
    <div
      data-slot="book-flip"
      role="group"
      aria-label={props["aria-labelledby"] ? undefined : "Book"}
      tabIndex={hideControls ? undefined : 0}
      {...props}
      className={cn(bookFlipVariants(), className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.target !== event.currentTarget)
          return;
        const target = {
          ArrowLeft: current - 1,
          ArrowRight: current + 1,
          Home: 0,
          End: pages.length - 1,
        }[event.key];
        if (target === undefined || !Number.isInteger(target)) return;
        event.preventDefault();
        turn(target);
      }}
    >
      {pages.length > 0 && (
        <div
          data-slot="book"
          className={cn(
            zuiBookFlipBook,
            spread && "grid-cols-2",
            bookClassName,
          )}
        >
          {spread && (
            <>
              <div
                data-slot="left-page"
                className={pageClasses}
                inert={!turned}
              >
                {leftPage}
              </div>
              <div
                data-slot="right-page"
                className={pageClasses}
                inert={turned}
              >
                {rightPage}
              </div>
            </>
          )}
          <div
            ref={leaf}
            data-slot="leaf"
            data-turned={turned}
            className={
              spread
                ? "absolute inset-[0_0_0_50%] origin-left [transform-style:preserve-3d] [transition:transform_780ms_cubic-bezier(.3,.67,.29,1)] data-[turned=true]:[transform:rotateY(-180deg)] motion-reduce:transition-none"
                : "grid origin-left"
            }
          >
            <div
              key={current}
              data-slot="page"
              className={cn(
                pageClasses,
                spread && "absolute inset-0 [backface-visibility:hidden]",
                spread && turned && "[transform:rotateY(180deg)]",
              )}
            >
              {pages[current]}
            </div>
            {spread && (
              <div
                aria-hidden="true"
                className={cn(
                  pageClasses,
                  "pointer-events-none absolute inset-0 [backface-visibility:hidden]",
                  !turned && "[transform:rotateY(180deg)]",
                )}
              />
            )}
          </div>
        </div>
      )}
      {!hideControls && pages.length > 1 && (
        <div data-slot="controls" className="z-10 mb-3 flex gap-2">
          <button
            type="button"
            className={zuiBookFlipControl}
            aria-disabled={current === 0}
            onClick={() => turn(current - 1)}
          >
            {previousLabel}
          </button>
          <button
            type="button"
            className={zuiBookFlipControl}
            aria-disabled={current === pages.length - 1}
            onClick={() => turn(current + 1)}
          >
            {nextLabel}
          </button>
        </div>
      )}
      <span className="sr-only" role="status">
        {formatPageStatus(pages.length ? current + 1 : 0, pages.length)}
      </span>
    </div>
  );
}
