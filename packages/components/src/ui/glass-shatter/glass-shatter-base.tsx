"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils";
import { motionAllowed } from "../../hooks/useMotionSurface";
import {
  zuiGlassShatterControl,
  zuiGlassShatterFragment,
  zuiGlassShatterSurface,
  zuiGlassShatterSkin,
} from "../../design-system/glass-shatter";
import type { GlassShatterProps } from "./types";
import { glassShatterVariants } from "./variants";

const shards = [
  ["0 0, 38% 0, 51% 43%, 0 33%", "-28%", "-22%", "-13deg"],
  ["38% 0, 80% 0, 72% 28%, 51% 43%", "-8%", "-31%", "12deg"],
  ["80% 0, 100% 0, 100% 42%, 72% 28%", "25%", "-19%", "19deg"],
  ["0 33%, 51% 43%, 28% 73%, 0 77%", "-34%", "8%", "-20deg"],
  ["51% 43%, 72% 28%, 100% 42%, 70% 76%", "34%", "4%", "21deg"],
  ["51% 43%, 70% 76%, 28% 73%", "4%", "14%", "-19deg"],
  ["0 77%, 28% 73%, 70% 76%, 44% 100%, 0 100%", "-18%", "25%", "16deg"],
  ["70% 76%, 100% 42%, 100% 100%, 44% 100%", "26%", "30%", "-15deg"],
] as const;

export function GlassShatter({
  children,
  shattered,
  defaultShattered = false,
  onShatteredChange,
  renderFragment,
  surfaceClassName,
  hideControl,
  shatterLabel = "Shatter glass",
  restoreLabel = "Restore glass",
  className,
  ...props
}: GlassShatterProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultShattered);
  const broken = shattered ?? uncontrolled;
  const [restoring, setRestoring] = useState(broken);
  const fragments = useRef<HTMLDivElement>(null);
  const wasBroken = useRef(broken);
  const showFragments = broken || restoring;

  useEffect(() => {
    const starting = broken && !wasBroken.current;
    wasBroken.current = broken;
    if (!starting) return;
    setRestoring(true);
    const layer = fragments.current;
    if (!layer || !motionAllowed()) return;
    const animations = Array.from(layer.children, (child) => {
      const fragment = child as HTMLElement;
      return fragment.animate?.(
        [{ transform: "none" }, { transform: fragment.style.transform }],
        { duration: 650, easing: "cubic-bezier(.15,.7,.25,1)" },
      );
    });
    return () => animations.forEach((animation) => animation?.cancel());
  }, [broken]);

  useEffect(() => {
    if (broken || !restoring) return;
    if (!motionAllowed()) {
      setRestoring(false);
      return;
    }
    const timer = setTimeout(() => setRestoring(false), 650);
    return () => clearTimeout(timer);
  }, [broken, restoring]);

  return (
    <div
      data-slot="glass-shatter"
      data-shattered={broken}
      {...props}
      className={cn(glassShatterVariants(), className)}
    >
      <div
        data-slot="surface"
        className={cn(zuiGlassShatterSurface, surfaceClassName)}
      >
        <div
          className={cn(
            zuiGlassShatterSkin,
            "grid size-full place-items-center rounded-[inherit]",
            showFragments && "opacity-0",
          )}
          inert={showFragments}
        >
          {children}
        </div>
        {showFragments && (
          <div
            ref={fragments}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
            inert
          >
            {shards.map(([polygon, x, y, rotation], index) => (
              <div
                key={polygon}
                data-slot="fragment"
                className={cn(zuiGlassShatterFragment, zuiGlassShatterSkin)}
                style={{
                  clipPath: "polygon(" + polygon + ")",
                  transform: broken
                    ? `translate(${x}, ${y}) rotate(${rotation}) scale(.94)`
                    : "none",
                }}
              >
                {renderFragment ? renderFragment(index) : children}
              </div>
            ))}
          </div>
        )}
      </div>
      {!hideControl && (
        <button
          className={zuiGlassShatterControl}
          type="button"
          onClick={() => {
            if (shattered === undefined) setUncontrolled(!broken);
            onShatteredChange?.(!broken);
          }}
        >
          {broken ? restoreLabel : shatterLabel}
        </button>
      )}
    </div>
  );
}
