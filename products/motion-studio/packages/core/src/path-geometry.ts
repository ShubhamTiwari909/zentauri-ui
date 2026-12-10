/**
 * SVG path geometry for following a path (Phase 9), with no DOM: path data is parsed, its first
 * outline flattened into points (curves and arcs subdivided finely), and measured, so a fraction
 * of its length gives a point and the direction of travel there.
 */
export type Point = { x: number; y: number };

const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
const CURVE_STEPS = 32;
/** Degrees per step along an arc. */
const ARC_STEP = 4;

/** Commands and numbers, numbers kept as written so arc flags can be read digit by digit. */
type Token = { command: string } | { number: string };

function tokens(d: string): Token[] {
  const out: Token[] = [];
  for (const part of d.match(/[MmLlHhVvCcSsQqTtAaZz]|[^MmLlHhVvCcSsQqTtAaZz]+/g) ?? []) {
    if (/^[A-Za-z]$/.test(part)) out.push({ command: part });
    else for (const n of part.match(NUMBER) ?? []) out.push({ number: n });
  }
  return out;
}

const isNumber = (token: Token | undefined): token is { number: string } =>
  token !== undefined && "number" in token;

/**
 * An arc's seven arguments. Its two flags are single digits that may be written without
 * separators ("a1 1 0 012 2"), so they're read a digit at a time from the raw text.
 */
function arcArgs(list: Token[], i: number): { args: number[]; next: number } | null {
  const args: number[] = [];
  let j = i;
  while (args.length < 7 && isNumber(list[j])) {
    const raw = (list[j] as { number: string }).number;
    if (args.length === 3 || args.length === 4) {
      const digit = raw.replace(/^-/, "")[0] ?? "";
      if (digit !== "0" && digit !== "1") return null;
      args.push(Number(digit));
      const rest = raw.slice(raw.indexOf(digit) + 1);
      if (rest === "") j++;
      else list[j] = { number: rest };
    } else {
      args.push(Number(raw));
      j++;
    }
  }
  return args.length === 7 ? { args, next: j } : null;
}

function cubic(p0: Point, p1: Point, p2: Point, p3: Point, out: Point[]) {
  for (let s = 1; s <= CURVE_STEPS; s++) {
    const t = s / CURVE_STEPS;
    const u = 1 - t;
    out.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    });
  }
}

function quadratic(p0: Point, p1: Point, p2: Point, out: Point[]) {
  for (let s = 1; s <= CURVE_STEPS; s++) {
    const t = s / CURVE_STEPS;
    const u = 1 - t;
    out.push({
      x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
      y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
    });
  }
}

/** An elliptical arc, from its endpoint form to its centre form (SVG 1.1, F.6.5), sampled. */
function arc(
  from: Point,
  rxIn: number,
  ryIn: number,
  rotation: number,
  large: number,
  sweep: number,
  to: Point,
  out: Point[],
) {
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0 || (from.x === to.x && from.y === to.y)) {
    out.push(to);
    return;
  }
  const phi = (rotation * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (from.x - to.x) / 2;
  const dy = (from.y - to.y) / 2;
  const x1 = cos * dx + sin * dy;
  const y1 = -sin * dx + cos * dy;
  const lambda = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const factor = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cx1 = (factor * rx * y1) / ry;
  const cy1 = (-factor * ry * x1) / rx;
  const cx = cos * cx1 - sin * cy1 + (from.x + to.x) / 2;
  const cy = sin * cx1 + cos * cy1 + (from.y + to.y) / 2;
  const angle = (ux: number, uy: number, vx: number, vy: number) =>
    Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const start = angle(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry);
  let delta = angle((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry);
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  const steps = Math.max(2, Math.ceil(Math.abs((delta * 180) / Math.PI) / ARC_STEP));
  for (let s = 1; s <= steps; s++) {
    const theta = start + (delta * s) / steps;
    out.push({
      x: cx + rx * Math.cos(theta) * cos - ry * Math.sin(theta) * sin,
      y: cy + rx * Math.cos(theta) * sin + ry * Math.sin(theta) * cos,
    });
  }
}

/** The path's first outline as points, in its own coordinates. */
export function flattenPath(d: string): Point[] {
  const list = tokens(d);
  const points: Point[] = [];
  let current: Point = { x: 0, y: 0 };
  let start: Point = { x: 0, y: 0 };
  let lastControl: Point | null = null;
  let lastQuad: Point | null = null;
  let command = "";
  let i = 0;
  let outlines = 0;
  const num = () => Number((list[i++] as { number: string }).number);
  while (i < list.length) {
    const token = list[i]!;
    if (!isNumber(token)) {
      command = token.command;
      i++;
    } else if (command === "M") command = "L";
    else if (command === "m") command = "l";
    const relative = command === command.toLowerCase();
    const base = relative ? current : { x: 0, y: 0 };
    const at = (x: number, y: number): Point => ({ x: base.x + x, y: base.y + y });
    const upper = command.toUpperCase();
    if (upper === "M") {
      // A second outline ends the first: only the first is followed.
      if (++outlines > 1) break;
      current = at(num(), num());
      start = current;
      points.push(current);
      lastControl = lastQuad = null;
      continue;
    }
    if (upper === "Z") {
      points.push(start);
      current = start;
      lastControl = lastQuad = null;
      continue;
    }
    if (!isNumber(list[i])) break;
    if (upper === "L") {
      current = at(num(), num());
      points.push(current);
      lastControl = lastQuad = null;
    } else if (upper === "H") {
      current = { x: (relative ? current.x : 0) + num(), y: current.y };
      points.push(current);
      lastControl = lastQuad = null;
    } else if (upper === "V") {
      current = { x: current.x, y: (relative ? current.y : 0) + num() };
      points.push(current);
      lastControl = lastQuad = null;
    } else if (upper === "C" || upper === "S") {
      const c1: Point =
        upper === "C"
          ? at(num(), num())
          : lastControl
            ? { x: 2 * current.x - lastControl.x, y: 2 * current.y - lastControl.y }
            : current;
      const c2 = at(num(), num());
      const end = at(num(), num());
      cubic(current, c1, c2, end, points);
      lastControl = c2;
      lastQuad = null;
      current = end;
    } else if (upper === "Q" || upper === "T") {
      const c: Point =
        upper === "Q"
          ? at(num(), num())
          : lastQuad
            ? { x: 2 * current.x - lastQuad.x, y: 2 * current.y - lastQuad.y }
            : current;
      const end = at(num(), num());
      quadratic(current, c, end, points);
      lastQuad = c;
      lastControl = null;
      current = end;
    } else if (upper === "A") {
      const parsed = arcArgs(list, i);
      if (!parsed) break;
      const [rx, ry, rotation, large, sweep, x, y] = parsed.args as [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
      ];
      i = parsed.next;
      const end = at(x, y);
      arc(current, rx, ry, rotation, large, sweep, end, points);
      current = end;
      lastControl = lastQuad = null;
    } else {
      break;
    }
  }
  return points;
}

/** A polyline measured along its length. */
export type MeasuredPath = { points: Point[]; lengths: number[]; total: number };

export function measure(points: Point[]): MeasuredPath {
  const lengths = [0];
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1]!;
    const b = points[k]!;
    lengths.push(lengths[k - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
  }
  return { points, lengths, total: lengths.at(-1) ?? 0 };
}

/** The point a fraction of the way along, and the direction of travel there in degrees. */
export function pointAlong(path: MeasuredPath, fraction: number): { point: Point; angle: number } {
  const { points, lengths, total } = path;
  if (points.length === 0) return { point: { x: 0, y: 0 }, angle: 0 };
  if (points.length === 1 || total === 0) return { point: points[0]!, angle: 0 };
  const distance = Math.min(1, Math.max(0, fraction)) * total;
  let k = 1;
  while (k < lengths.length - 1 && lengths[k]! < distance) k++;
  // Skip zero-length steps (a Z back to a start point already reached).
  let a = points[k - 1]!;
  let b = points[k]!;
  let span = lengths[k]! - lengths[k - 1]!;
  while (span === 0 && k < points.length - 1) {
    k++;
    a = points[k - 1]!;
    b = points[k]!;
    span = lengths[k]! - lengths[k - 1]!;
  }
  const t = span === 0 ? 0 : (distance - lengths[k - 1]!) / span;
  return {
    point: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t },
    angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
  };
}
