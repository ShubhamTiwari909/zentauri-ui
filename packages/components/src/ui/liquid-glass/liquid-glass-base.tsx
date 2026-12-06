"use client";

import { cn } from "../../lib/utils";
import type { CSSProperties } from "react";
import { useScrollProgress } from "../../hooks/useMotionSurface";
import {
  zuiLiquidGlassBackdrop,
  zuiLiquidGlassSurface,
} from "../../design-system/liquid-glass";
import type { LiquidGlassProps } from "./types";
import { liquidGlassVariants } from "./variants";

export function LiquidGlass({
  children,
  progress,
  scrollRef,
  onProgressChange,
  backdrop,
  backdropClassName,
  surfaceClassName,
  className,
  style,
  ...props
}: LiquidGlassProps) {
  const value = useScrollProgress(progress, scrollRef, onProgressChange);

  return (
    <div
      data-slot="liquid-glass"
      {...props}
      className={cn(liquidGlassVariants(), className)}
      style={{ ...style, "--motion-progress": value } as CSSProperties}
    >
      <div
        data-slot="backdrop"
        className={cn(zuiLiquidGlassBackdrop, backdropClassName)}
      >
        {backdrop}
      </div>
      <div
        data-slot="surface"
        className={cn(zuiLiquidGlassSurface, surfaceClassName)}
      >
        {children}
      </div>
    </div>
  );
}
