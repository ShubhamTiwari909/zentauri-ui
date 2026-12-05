"use client";

import { cn } from "../../lib/utils";
import { usePointerSurface } from "../../hooks/useMotionSurface";
import {
  zuiFlashlightModeScene,
  zuiFlashlightModeShade,
} from "../../design-system/flashlight-mode";
import type { FlashlightModeProps } from "./types";
import { flashlightModeVariants } from "./variants";

export function FlashlightMode({
  children,
  point,
  sceneClassName,
  className,
  style,
  tabIndex,
  onPointerDown,
  onPointerMove,
  onKeyDown,
  "aria-label": label,
  ...props
}: FlashlightModeProps) {
  const surface = usePointerSurface(point);

  return (
    <div
      role="group"
      aria-label={
        label ?? (props["aria-labelledby"] ? undefined : "Flashlight")
      }
      tabIndex={tabIndex ?? 0}
      data-slot="flashlight-mode"
      {...props}
      ref={surface.ref}
      className={cn(flashlightModeVariants(), className)}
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
        data-slot="scene"
        className={cn(
          zuiFlashlightModeScene,
          "zui-flashlight-scene",
          sceneClassName,
        )}
      >
        {children}
      </div>
      <span aria-hidden="true" className={zuiFlashlightModeShade} />
    </div>
  );
}
