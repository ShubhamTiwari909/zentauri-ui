import { describe, expect, it } from "vitest";
import { resizeFrame, rotate, snapValue, spanLines } from "./geometry";

const frame = { x: 100, y: 100, width: 200, height: 100 };
const close = (actual: number, expected: number) => expect(actual).toBeCloseTo(expected, 6);

describe("resizeFrame", () => {
  it("grows from the right edge, keeping the left edge fixed", () => {
    expect(resizeFrame(frame, { x: 1, y: 0 }, { x: 50, y: 30 }, 0, 1, false)).toEqual({
      x: 100,
      y: 100,
      width: 250,
      height: 100,
    });
  });

  it("grows from the top-left corner, keeping the bottom-right fixed", () => {
    const next = resizeFrame(frame, { x: -1, y: -1 }, { x: -20, y: -10 }, 0, 1, false);
    expect(next).toEqual({ x: 80, y: 90, width: 220, height: 110 });
  });

  it("keeps the aspect ratio with Shift", () => {
    const next = resizeFrame(frame, { x: 1, y: 1 }, { x: 100, y: 0 }, 0, 1, true);
    expect(next.width / next.height).toBeCloseTo(2, 6);
    expect(next.width).toBe(300);
  });

  it("keeps the opposite edge fixed on screen when the element is rotated", () => {
    // Rotated 90°: the frame's right edge points down on screen. Its left edge (pointing up) must
    // stay put, so the centre moves down by half the growth.
    const next = resizeFrame(frame, { x: 1, y: 0 }, { x: 40, y: 0 }, 90, 1, false);
    const center = { x: next.x + next.width / 2, y: next.y + next.height / 2 };
    close(center.x, 200);
    close(center.y, 170);
    expect(next.width).toBe(240);
  });

  it("never shrinks below 1 px", () => {
    expect(resizeFrame(frame, { x: 1, y: 0 }, { x: -500, y: 0 }, 0, 1, false).width).toBe(1);
  });
});

describe("helpers", () => {
  it("rotates clockwise in screen coordinates", () => {
    const v = rotate({ x: 1, y: 0 }, 90);
    close(v.x, 0);
    close(v.y, 1);
  });

  it("snaps to the nearest target in range", () => {
    expect(snapValue(97, [0, 100, 200], 5)).toBe(100);
    expect(snapValue(150, [0, 100, 200], 5)).toBeNull();
    expect(spanLines(10, 20)).toEqual([10, 20, 30]);
  });
});
