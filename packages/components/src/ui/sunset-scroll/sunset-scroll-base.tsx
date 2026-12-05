"use client";

import { cn } from "../../lib/utils";
import type { CSSProperties } from "react";
import { useScrollProgress } from "../../hooks/useMotionSurface";
import {
  zuiSunsetScrollContent,
  zuiSunsetScrollNight,
  zuiSunsetScrollSun,
  zuiSunsetScrollMoon,
  zuiSunsetScrollHorizon,
} from "../../design-system/sunset-scroll";
import type { SunsetScrollProps } from "./types";
import { sunsetScrollVariants } from "./variants";

export function SunsetScroll({
  children,
  progress,
  scrollRef,
  onProgressChange,
  day,
  night,
  className,
  style,
  ...props
}: SunsetScrollProps) {
  const value = useScrollProgress(progress, scrollRef, onProgressChange);

  return (
    <div
      data-slot="sunset-scroll"
      {...props}
      className={cn(sunsetScrollVariants(), className)}
      style={{ ...style, "--motion-progress": value } as CSSProperties}
    >
      <div
        aria-hidden="true"
        inert
        className="pointer-events-none absolute inset-0 [opacity:calc(1-var(--motion-progress))]"
      >
        {day}
      </div>
      <div
        aria-hidden="true"
        inert
        data-slot="night"
        className={zuiSunsetScrollNight}
      >
        {night}
      </div>
      <span aria-hidden="true" data-slot="sun" className={zuiSunsetScrollSun} />
      <span
        aria-hidden="true"
        data-slot="moon"
        className={zuiSunsetScrollMoon}
      />
      <div
        aria-hidden="true"
        data-slot="horizon"
        className={zuiSunsetScrollHorizon}
      />
      <div data-slot="content" className={zuiSunsetScrollContent}>
        {typeof children === "function" ? children(value) : children}
      </div>
    </div>
  );
}
