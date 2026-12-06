"use client";

import { useCallback, useEffect, useRef } from "react";
import { cn } from "../../lib/utils";
import {
  center,
  motionAllowed,
  pointerPoint,
  clamp,
  type SurfacePoint,
} from "../../hooks/useMotionSurface";
import {
  zuiPondRippleControl,
  zuiPondRippleRipple,
} from "../../design-system/pond-ripple";
import type { PondRippleProps } from "./types";
import { pondRippleVariants } from "./variants";

export function PondRipple({
  children,
  origin,
  hideControl,
  rippleLabel = "Make a ripple",
  className,
  onPointerDown,
  ...props
}: PondRippleProps) {
  const rings = useRef<HTMLDivElement>(null);
  const active = useRef<Animation[]>([]);
  const previousOrigin = useRef(origin);

  const ripple = useCallback((point: SurfacePoint) => {
    const layer = rings.current;
    if (!layer) return;
    active.current.forEach((animation) => animation.cancel());
    active.current = [];
    layer.style.left = clamp(point.x, 100) + "%";
    layer.style.top = clamp(point.y, 100) + "%";
    layer.hidden = false;

    const animate = motionAllowed();
    for (const [index, ring] of Array.from(layer.children).entries()) {
      const stationary = `translate(-50%, -50%) scale(${0.8 - index * 0.2})`;
      const animation = ring.animate?.(
        animate
          ? [
              { transform: "translate(-50%, -50%) scale(.02)", opacity: 0.65 },
              { opacity: 0.9, offset: 0.2 },
              { transform: "translate(-50%, -50%) scale(1)", opacity: 0 },
            ]
          : [
              { transform: stationary, opacity: 0.72 },
              { transform: stationary, opacity: 0.72, offset: 0.65 },
              { transform: stationary, opacity: 0 },
            ],
        {
          duration: animate ? 950 : 350,
          delay: animate ? [0, 110, 200][index] : 0,
          easing: "ease-out",
          fill: "both",
        },
      );
      if (animation) active.current.push(animation);
    }
  }, []);

  useEffect(() => {
    if (origin && origin !== previousOrigin.current) ripple(origin);
    previousOrigin.current = origin;
  }, [origin, ripple]);

  useEffect(
    () => () => active.current.forEach((animation) => animation.cancel()),
    [],
  );

  return (
    <div
      data-slot="pond-ripple"
      {...props}
      className={cn(pondRippleVariants(), className)}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (
          !event.defaultPrevented &&
          event.button === 0 &&
          !(event.target as HTMLElement).closest(
            "button, a, input, textarea, select, [contenteditable]",
          )
        ) {
          ripple(pointerPoint(event));
        }
      }}
    >
      {children}
      <div
        data-slot="rings"
        aria-hidden="true"
        ref={rings}
        className="pointer-events-none absolute"
        hidden
      >
        {[0, 1, 2].map((index) => (
          <span key={index} className={zuiPondRippleRipple} />
        ))}
      </div>
      {!hideControl && (
        <button
          type="button"
          className={zuiPondRippleControl}
          onClick={() => ripple(center)}
        >
          {rippleLabel}
        </button>
      )}
    </div>
  );
}
