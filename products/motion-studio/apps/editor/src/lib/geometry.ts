import type { MotionElement } from "@motion-studio/core";

export type Vec = { x: number; y: number };
export type Frame = MotionElement["frame"];

const RAD = Math.PI / 180;

/** Rotate a vector by degrees (screen convention: positive is clockwise). */
export function rotate(v: Vec, degrees: number): Vec {
  if (!degrees) return v;
  const c = Math.cos(degrees * RAD);
  const s = Math.sin(degrees * RAD);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

/**
 * Resize a frame from a handle. `handle` is the direction it points: each of x and y is −1, 0 or
 * 1 (a corner is ±1, ±1; an edge has one 0). `local` is the pointer's travel in the element's own
 * unrotated, unscaled axes. The opposite edge or corner stays where it is on screen, even when the
 * element is rotated (`rotation`) or scaled (`scale`) around its centre. Shift keeps the aspect.
 */
export function resizeFrame(
  frame: Frame,
  handle: Vec,
  local: Vec,
  rotation: number,
  scale: number,
  keepAspect: boolean,
): Frame {
  let width = Math.max(1, frame.width + handle.x * local.x);
  let height = Math.max(1, frame.height + handle.y * local.y);
  if (keepAspect) {
    const ratio = frame.width / frame.height;
    if (handle.x === 0) width = height * ratio;
    else if (handle.y === 0) height = width / ratio;
    else if (width / frame.width > height / frame.height) height = width / ratio;
    else width = height * ratio;
  }
  // The centre moves half the growth toward the dragged side, rotated and scaled as drawn.
  const shift = rotate(
    {
      x: (handle.x * (width - frame.width) * scale) / 2,
      y: (handle.y * (height - frame.height) * scale) / 2,
    },
    rotation,
  );
  const center = {
    x: frame.x + frame.width / 2 + shift.x,
    y: frame.y + frame.height / 2 + shift.y,
  };
  return { ...frame, x: center.x - width / 2, y: center.y - height / 2, width, height };
}

/** Snap a value to the nearest target within a threshold; returns the target used, if any. */
export function snapValue(value: number, targets: number[], threshold: number) {
  let best: number | null = null;
  for (const target of targets) {
    if (
      Math.abs(target - value) <= threshold &&
      (best === null || Math.abs(target - value) < Math.abs(best - value))
    ) {
      best = target;
    }
  }
  return best;
}

/** The left, centre and right (or top, middle and bottom) lines of a span. */
export const spanLines = (start: number, size: number) => [start, start + size / 2, start + size];
