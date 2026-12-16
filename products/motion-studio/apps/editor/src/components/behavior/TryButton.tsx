import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { mountBehavior } from "@motion-studio/engines";
import type { Behavior, MotionElement } from "@motion-studio/core";
export function TryButton({
  element,
  behavior,
  style,
  live,
  tilt,
}: {
  element: MotionElement;
  behavior: Behavior;
  style: CSSProperties;
  live: boolean;
  tilt?: number | undefined;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (live && ref.current) return mountBehavior(ref.current, behavior);
  }, [behavior, live, tilt]);
  const { left, top, width, height, opacity, transform, backfaceVisibility, visibility, ...paint } =
    style;
  const label = element.type === "text" ? element.content : element.name;
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      tabIndex={live ? 0 : -1}
      data-try-id={element.id}
      data-ms-tilt={tilt}
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        opacity,
        transform,
        backfaceVisibility,
        visibility,
        padding: 0,
        border: 0,
        background: "transparent",
        cursor: "pointer",
        textAlign: "left",
      }}
    >
      <span
        data-ms-visual=""
        style={{ ...paint, left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none" }}
      >
        {element.type === "text" ? element.content : null}
      </span>
    </button>
  );
}
