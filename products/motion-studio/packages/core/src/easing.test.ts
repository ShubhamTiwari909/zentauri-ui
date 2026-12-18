import { describe, expect, it } from "vitest";
import { cubicBezier, PRESET_CURVES, resolveEase } from "./easing";

/** The curve point at parameter s, straight from the Bernstein form. */
function bezierPoint(p1: number, p2: number, s: number) {
  const u = 1 - s;
  return 3 * u * u * s * p1 + 3 * u * s * s * p2 + s * s * s;
}

const CURVES: Record<string, readonly [number, number, number, number]> = {
  ...PRESET_CURVES,
  expoOut: [0.16, 1, 0.3, 1],
  overshoot: [0.34, 1.56, 0.64, 1],
  anticipate: [0.36, -0.4, 0.6, 1],
  steepStart: [0, 0.9, 0.1, 1],
};

describe("cubicBezier", () => {
  for (const [name, [x1, y1, x2, y2]] of Object.entries(CURVES)) {
    it(`${name} matches the analytic curve to 1e-5`, () => {
      const ease = cubicBezier(x1, y1, x2, y2);
      for (let i = 1; i < 200; i++) {
        const s = i / 200;
        const x = bezierPoint(x1, x2, s);
        const y = bezierPoint(y1, y2, s);
        expect(ease(x)).toBeCloseTo(y, 5);
      }
    });

    it(`${name} pins its endpoints`, () => {
      const ease = cubicBezier(x1, y1, x2, y2);
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
      expect(ease(-0.5)).toBe(0);
      expect(ease(1.5)).toBe(1);
    });
  }

  it("is symmetric for easeInOut", () => {
    const ease = resolveEase("easeInOut");
    for (const x of [0.1, 0.25, 0.4, 0.5]) expect(ease(x) + ease(1 - x)).toBeCloseTo(1, 6);
    expect(ease(0.5)).toBeCloseTo(0.5, 6);
  });

  it("puts easeIn below linear and easeOut above it", () => {
    const easeIn = resolveEase("easeIn");
    const easeOut = resolveEase("easeOut");
    for (const x of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      expect(easeIn(x)).toBeLessThan(x);
      expect(easeOut(x)).toBeGreaterThan(x);
    }
  });

  it("lets y leave 0–1 for overshoot curves", () => {
    const ease = resolveEase([0.34, 1.56, 0.64, 1]);
    const peak = Math.max(...Array.from({ length: 100 }, (_, i) => ease(i / 100)));
    expect(peak).toBeGreaterThan(1);
  });
});

describe("resolveEase", () => {
  it("rejects unknown and inherited preset names from untyped callers", () => {
    for (const name of ["constructor", "__proto__", "toString", "unknown"]) {
      expect(() => resolveEase(name as never)).toThrow("Unknown easing preset");
    }
  });

  it("treats a missing ease and 'linear' as identity", () => {
    expect(resolveEase(undefined)(0.37)).toBe(0.37);
    expect(resolveEase("linear")(0.37)).toBe(0.37);
  });

  it("returns the same function for equal curves", () => {
    expect(resolveEase([0.16, 1, 0.3, 1])).toBe(resolveEase([0.16, 1, 0.3, 1]));
  });
});
