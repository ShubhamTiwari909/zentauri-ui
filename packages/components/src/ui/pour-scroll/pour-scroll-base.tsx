"use client";

import { cn } from "../../lib/utils";
import type { CSSProperties } from "react";
import { useScrollProgress } from "../../hooks/useMotionSurface";
import {
  zuiPourScrollFill,
  zuiPourScrollVessel,
} from "../../design-system/pour-scroll";
import type { PourScrollProps } from "./types";
import { pourScrollVariants } from "./variants";

export function PourScroll({
  children,
  progress,
  scrollRef,
  onProgressChange,
  vesselClassName,
  className,
  style,
  ...props
}: PourScrollProps) {
  const value = useScrollProgress(progress, scrollRef, onProgressChange);

  return (
    <div
      data-slot="pour-scroll"
      {...props}
      className={cn(pourScrollVariants(), className)}
      style={{ ...style, "--motion-progress": value } as CSSProperties}
    >
      <div
        data-slot="vessel"
        className={cn(zuiPourScrollVessel, vesselClassName)}
      >
        <div
          hidden={value === 0}
          aria-hidden="true"
          data-slot="fill"
          className={zuiPourScrollFill}
        />
        {typeof children === "function" ? children(value) : children}
      </div>
    </div>
  );
}
