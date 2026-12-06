"use client";

import { cn } from "../../lib/utils";
import { usePointerSurface } from "../../hooks/useMotionSurface";
import { zuiSilkPageSurface } from "../../design-system/silk-page";
import type { SilkPageProps } from "./types";
import { silkPageVariants } from "./variants";

export function SilkPage({
  children,
  point,
  surfaceClassName,
  className,
  style,
  tabIndex,
  onPointerDown,
  onPointerMove,
  onKeyDown,
  "aria-label": label,
  ...props
}: SilkPageProps) {
  const surface = usePointerSurface(point);

  return (
    <div
      role="group"
      aria-label={
        label ?? (props["aria-labelledby"] ? undefined : "Silk surface")
      }
      tabIndex={tabIndex ?? 0}
      data-slot="silk-page"
      {...props}
      ref={surface.ref}
      className={cn(silkPageVariants(), className)}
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
      <div
        data-slot="surface"
        className={cn(zuiSilkPageSurface, surfaceClassName)}
      >
        {children}
      </div>
    </div>
  );
}
