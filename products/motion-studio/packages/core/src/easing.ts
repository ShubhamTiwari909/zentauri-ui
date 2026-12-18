import type { Ease, SpringEase } from "./schema";

export type EasingFunction = (progress: number) => number;

/**
 * Presets are the CSS cubic-bezier definitions (ADR 0002). Adapters must reproduce these
 * curves exactly; an engine's own "easeOut" is not the same curve.
 */
export const PRESET_CURVES = {
  easeIn: [0.42, 0, 1, 1],
  easeOut: [0, 0, 0.58, 1],
  easeInOut: [0.42, 0, 0.58, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;

const linear: EasingFunction = (progress) => progress;

const NEWTON_ITERATIONS = 8;
const NEWTON_EPSILON = 1e-7;
const BISECTION_EPSILON = 1e-7;
const BISECTION_MAX_ITERATIONS = 40;

/**
 * A cubic-bezier timing function, as CSS defines it: control points (0,0), (x1,y1), (x2,y2), (1,1).
 * Solves x(s) = progress for the curve parameter s (Newton, falling back to bisection), returns y(s).
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): EasingFunction {
  if (x1 === y1 && x2 === y2) return linear;

  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (s: number) => ((ax * s + bx) * s + cx) * s;
  const sampleY = (s: number) => ((ay * s + by) * s + cy) * s;
  const slopeX = (s: number) => (3 * ax * s + 2 * bx) * s + cx;

  const solveS = (x: number) => {
    let s = x;
    for (let i = 0; i < NEWTON_ITERATIONS; i++) {
      const error = sampleX(s) - x;
      if (Math.abs(error) < NEWTON_EPSILON) return s;
      const slope = slopeX(s);
      if (Math.abs(slope) < 1e-6) break;
      s -= error / slope;
    }
    let lo = 0;
    let hi = 1;
    s = x;
    for (let i = 0; i < BISECTION_MAX_ITERATIONS && hi - lo > BISECTION_EPSILON; i++) {
      if (sampleX(s) < x) lo = s;
      else hi = s;
      s = (lo + hi) / 2;
    }
    return s;
  };

  return (progress) => {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    return sampleY(solveS(progress));
  };
}

/** A spring's parameters, without the schema's type tag. */
export type SpringParams = Pick<SpringEase, "stiffness" | "damping" | "mass">;

/**
 * A damped spring's position from 0 toward 1 at `t` seconds, starting at rest: the closed-form
 * solution of m·x'' + c·x' + k·(x − 1) = 0 with x(0) = 0 and x'(0) = 0. Under-, critically and
 * over-damped springs each have their own form. The exported code carries this same function,
 * so every engine draws the same curve.
 */
export function springPosition({ stiffness, damping, mass }: SpringParams, t: number): number {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return (
      1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t))
    );
  }
  if (zeta === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const root = w0 * Math.sqrt(zeta * zeta - 1);
  const r1 = -zeta * w0 + root;
  const r2 = -zeta * w0 - root;
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}

/**
 * The spring as an easing over a segment `durationSeconds` long. It runs in real time, so the
 * curve doesn't stretch with the segment; at the segment's end it lands on 1.
 */
export function springEasing(params: SpringParams, durationSeconds: number): EasingFunction {
  return (progress) => {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    return springPosition(params, progress * durationSeconds);
  };
}

/** Within this distance of the target (as a fraction of the travel), a spring counts as settled. */
export const SPRING_REST = 0.001;

/**
 * When a spring settles, in ms: the moment after which it stays within SPRING_REST of its target.
 * Scans in 1 ms steps up to 10 s; a spring still moving then reports 10 000.
 */
export function springSettleTime(params: SpringParams): number {
  let last = 0;
  for (let ms = 1; ms <= 10_000; ms++) {
    if (Math.abs(springPosition(params, ms / 1000) - 1) > SPRING_REST) last = ms;
  }
  return Math.min(10_000, last + 1);
}

/** The most a spring overshoots its target, as a fraction of the travel (0 for no bounce). */
export function springOvershoot(params: SpringParams): number {
  let peak = 0;
  for (let ms = 1; ms <= 4_000; ms++) peak = Math.max(peak, springPosition(params, ms / 1000) - 1);
  return peak;
}

export const isSpring = (ease: Ease | undefined): ease is SpringEase =>
  typeof ease === "object" && !Array.isArray(ease);

const cache = new Map<string, EasingFunction>();

/**
 * The easing function for a keyframe's ease. A missing ease is linear. A spring needs the
 * segment's length (ms), since it runs in real time.
 */
export function resolveEase(ease: Ease | undefined, segmentMs = 1000): EasingFunction {
  if (ease === undefined || ease === "linear") return linear;
  if (isSpring(ease)) {
    const key = `spring:${ease.stiffness},${ease.damping},${ease.mass},${segmentMs}`;
    let fn = cache.get(key);
    if (!fn) {
      fn = springEasing(ease, segmentMs / 1000);
      cache.set(key, fn);
    }
    return fn;
  }
  // Plain JS callers can bypass the project schema. Never index a prototype with their input.
  let points: readonly [number, number, number, number];
  switch (ease) {
    case "easeIn":
      points = PRESET_CURVES.easeIn;
      break;
    case "easeOut":
      points = PRESET_CURVES.easeOut;
      break;
    case "easeInOut":
      points = PRESET_CURVES.easeInOut;
      break;
    default:
      if (!Array.isArray(ease)) throw new TypeError("Unknown easing preset");
      points = ease;
  }
  const key = points.join(",");
  let fn = cache.get(key);
  if (!fn) {
    fn = cubicBezier(points[0], points[1], points[2], points[3]);
    cache.set(key, fn);
  }
  return fn;
}
