import { InputSchema, type Input } from "../behavior";
import { z } from "zod";
const px = z.number().min(-4000).max(4000);
const velocity = z.number().min(-1500).max(1500);
const point = z.strictObject({ x: px, y: px, vx: velocity, vy: velocity });
const input = z.strictObject({
  atMs: z.number().int().min(0).max(10000),
  vx: velocity,
  vy: velocity,
});
/** Convert ordered R10 pointer recordings to bounded velocity impulses. */
export function recordedReleases(events: Input[]) {
  const result: Release[] = [];
  let last: { id: number; x: number; y: number; at: number } | undefined;
  let previous = -1;
  for (const event of z.array(InputSchema).max(128).parse(events)) {
    if (event.at < previous) throw new RangeError("Use ordered events.");
    previous = event.at;
    if (event.type === "reset" || event.type === "escape") last = undefined;
    if (!("id" in event)) continue;
    if (event.type === "down") {
      last = event;
      continue;
    }
    if (!last || last.id !== event.id) continue;
    if (event.type === "move") {
      last = event;
      continue;
    }
    if (event.type === "up" && event.at > last.at) {
      const delta = event.at - last.at;
      const speed = (v: number) => Math.max(-1500, Math.min(1500, (v * 1000) / delta));
      result.push({
        atMs: Math.round(event.at),
        vx: speed(event.x - last.x),
        vy: speed(event.y - last.y),
      });
    }
    last = undefined;
  }
  return inputs.parse(result);
}
export type Release = z.infer<typeof input>;
const inputs = z.array(input).max(64);
export const SimulationSchema = z
  .strictObject({
    version: z.literal(1),
    units: z.literal("css-px/s").default("css-px/s"),
    stepHz: z.literal(120).default(120),
    kind: z.enum(["bounce", "inertia", "spring", "orbit", "wave", "noise", "confetti"]),
    seed: z.number().int().min(0).max(4294967295),
    durationMs: z.number().int().min(100).max(10000),
    initial: point.default({ x: 0, y: 0, vx: 100, vy: 0 }),
    floorY: px.default(200),
    walls: z.tuple([px, px]).optional(),
    gravityY: z.number().min(0).max(4000).default(800),
    restitution: z.number().min(0).max(1).default(0.5),
    damping: z.number().min(0).max(30).optional(),
    force: z.strictObject({ x: px, y: px, strength: px }).optional(),
    radius: z.number().min(1).max(500).default(80),
    periodMs: z.number().int().min(250).max(10000).default(1500),
    count: z.number().int().min(1).max(200).default(1),
    spread: z.number().min(0).max(1500).default(250),
    lifetimeMs: z.number().int().min(100).max(10000).default(1000),
    spawnMs: z.number().int().min(0).max(9900).default(0),
    palette: z
      .array(z.string().regex(/^#[a-fA-F0-9]{6}$/))
      .min(1)
      .max(12)
      .default(["#2563eb", "#e14f67", "#008577", "#e38a14"]),
    recordedInputs: inputs.default([]),
  })
  .superRefine((s, ctx) => {
    function issue(field: string, message: string) {
      ctx.addIssue({ code: "custom", path: [field], message });
    }
    if (s.spawnMs > s.durationMs - 100) issue("spawnMs", "Leave at least 100 ms for motion.");
    if (s.kind === "bounce" && s.initial.y > s.floorY) issue("floorY", "Start above the floor.");
    if (
      s.walls &&
      (s.walls[1] - s.walls[0] < 10 || s.initial.x < s.walls[0] || s.initial.x > s.walls[1])
    )
      issue("walls", "Start within walls at least 10 px apart.");
    if (
      s.recordedInputs.some(
        (r, i) => r.atMs > s.durationMs || (i > 0 && s.recordedInputs[i - 1]!.atMs >= r.atMs),
      )
    )
      issue("recordedInputs", "Use increasing release times within the clip.");
    if (
      ["wave", "noise", "orbit"].includes(s.kind) &&
      (s.force || s.recordedInputs.length || s.walls || s.damping)
    )
      issue("kind", "Use dynamic motion for recorded inputs, forces, damping or walls.");
  });
export type SimulationSpec = z.input<typeof SimulationSchema>;
type Settings = z.output<typeof SimulationSchema>;
export type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  opacity: number;
  id: string;
  color: string;
  ageMs: number;
};
type Cursor = { x: number; y: number; vx: number; vy: number; event: number; time: number };
type Impact = { time: number; axis: "x" | "y"; speed: number; after: number };
// Independent integer streams. Random values are addressed by (seed, particle, draw).
function random(seed: number, index: number, draw: number) {
  let h = (seed ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(draw + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Exact constant-acceleration segments. Only outward crossings count, including t=0.
function integrate(p: Cursor, s: Settings, until: number, record?: (i: Impact) => void) {
  const dt = (until - p.time) / 1000;
  if (dt <= 0) return;
  const drag = s.damping ?? (s.kind === "spring" ? 12 : s.kind === "inertia" ? 3 : 0);
  const k = s.kind === "spring" ? 80 : 0;
  const f = s.force,
    dx = (f?.x ?? 0) - p.x,
    dy = (f?.y ?? 0) - p.y;
  const power = (f?.strength ?? 0) / Math.max(1, Math.hypot(dx, dy));
  const clamp = (n: number) => Math.max(-8000, Math.min(n, 8000));
  const ax = clamp(dx * power - k * (p.x - s.initial.x) - drag * p.vx);
  const ay = clamp(
    dy * power -
      k * (p.y - s.initial.y) -
      drag * p.vy +
      (s.kind === "bounce" || s.kind === "confetti" ? s.gravityY : 0),
  );
  for (const axis of ["x", "y"] as const) {
    const v = axis === "x" ? "vx" : "vy",
      a = axis === "x" ? ax : ay;
    let remaining = dt;
    for (let iter = 0; iter < 8 && remaining > 0; iter++) {
      let hit = Infinity,
        bound = 0;
      function crossing(edge: number, sign: number) {
        const d = (edge - p[axis]) * sign,
          u = p[v] * sign,
          g = a * sign;
        const disc = u * u + 2 * g * d;
        if (disc < 0 || (d === 0 && u === 0 && g < 0)) return;
        const t =
          d === 0 && u >= 0
            ? 0
            : g === 0
              ? u > 0
                ? d / u
                : Infinity
              : u > 0
                ? (2 * d) / (Math.sqrt(disc) + u)
                : (Math.sqrt(disc) - u) / g;
        if (t >= 0 && t < hit && u + g * t >= 0) {
          hit = t;
          bound = edge;
        }
      }
      if (axis === "x" && s.walls) {
        crossing(s.walls[0], -1);
        crossing(s.walls[1], 1);
      }
      if (axis === "y" && s.kind === "bounce") crossing(s.floorY, 1);
      if (hit > remaining) {
        p[axis] += p[v] * remaining + (a * remaining * remaining) / 2;
        p[v] += a * remaining;
        break;
      }
      p[axis] = bound;
      remaining -= hit;
      const speed = p[v] + a * hit;
      p[v] = Math.abs(speed * s.restitution) < 2 ? 0 : -speed * s.restitution;
      if (speed !== 0) record?.({ time: until - remaining * 1000, axis, speed, after: p[v] });
      if (
        p[v] === 0 &&
        ((axis === "y" && a >= 0) || (axis === "x" && (bound === s.walls?.[0] ? a <= 0 : a >= 0)))
      )
        break;
      if (iter === 7) p[v] = 0;
    }
  }
  p.time = until;
}
export function createParticle(s: Settings, index: number) {
  const rand = (i: number) => random(s.seed, index, i);
  const start = Math.floor((s.spawnMs * index) / Math.max(1, s.count - 1));
  const burst = s.kind === "confetti";
  const life = Math.min(s.durationMs - start, s.lifetimeMs);
  const initial = { ...s.initial, event: 0, time: 0 };
  if (burst) {
    initial.vx += (rand(1) * 2 - 1) * s.spread;
    initial.vy -= rand(2) * s.spread;
  }
  const id = "particle-" + (index + 1),
    color = s.palette[Math.floor(rand(0) * s.palette.length)]!;
  const phase = 2 * Math.PI * (index / s.count + rand(3) * 0.04);
  const checkpoints = new Map<number, Cursor>([[0, initial]]);
  let latest = initial,
    events = s.recordedInputs;
  function advance(prev: Cursor, time: number, record?: (i: Impact) => void) {
    const p = { ...prev };
    while (p.time < time || (events[p.event] && events[p.event]!.atMs - start <= time)) {
      const r = events[p.event],
        at = r ? r.atMs - start : Infinity;
      const tick = ((Math.floor((p.time * 120) / 1000 + 1e-8) + 1) * 1000) / 120;
      const end = Math.min(tick, time, at);
      integrate(p, s, end, record);
      if (r && at <= p.time) {
        if (at >= 0) {
          p.vx = r.vx;
          p.vy = r.vy;
        }
        p.event++;
      }
    }
    return p;
  }
  function sample(ms: number, record?: (i: Impact) => void): Body {
    const ageMs = Math.max(0, Math.min(ms - start, burst ? life : s.durationMs - start));
    const opacity = burst
      ? Math.min(1, ageMs / 30, (life - ageMs) / 60)
      : start
        ? Math.min(1, ageMs / 30)
        : 1;
    const meta = { id, color, ageMs, opacity };
    if (["orbit", "wave", "noise"].includes(s.kind)) {
      const w = (2 * Math.PI) / s.periodMs,
        t = w * ageMs + phase;
      if (s.kind === "noise") {
        // Smooth value noise. Address two independent lattice streams directly on seek.
        const u = ageMs / s.periodMs,
          n = Math.floor(u),
          f = u - n;
        const axis = (offset: number) => {
          const a = rand(offset + 2 * n),
            b = rand(offset + 2 * n + 2);
          return {
            position: s.radius * (2 * (a + (b - a) * f * f * (3 - 2 * f)) - 1),
            velocity: (12000 * s.radius * (b - a) * f * (1 - f)) / s.periodMs,
          };
        };
        const x = axis(5),
          y = axis(6);
        return {
          ...meta,
          x: initial.x + x.position,
          y: initial.y + y.position,
          vx: x.velocity,
          vy: y.velocity,
        };
      }
      const orbit = s.kind === "orbit";
      return {
        ...meta,
        x: initial.x + s.radius * (orbit ? Math.cos(t) : ageMs / s.durationMs),
        y: initial.y + s.radius * Math.sin(t),
        vx: s.radius * 1000 * (orbit ? -w * Math.sin(t) : 1 / s.durationMs),
        vy: s.radius * w * 1000 * Math.cos(t),
      };
    }
    const end = Math.floor((ageMs * 120) / 1000 + 1e-8);
    let key = Math.floor(end / 30) * 30;
    while (!checkpoints.has(key)) key -= 30;
    let p = checkpoints.get(key)!;
    if (latest.time <= ageMs && latest.time >= p.time) p = latest;
    for (let i = Math.floor((p.time * 120) / 1000 + 1e-8) + 1; i <= end; i++) {
      p = advance(p, (i * 1000) / 120, record);
      if (i % 30 === 0) checkpoints.set(i, p);
    }
    latest = p;
    const state = advance(p, ageMs, record);
    return { ...meta, x: state.x, y: state.y, vx: state.vx, vy: state.vy };
  }
  function replace(next: Release[], from: number) {
    events = next;
    for (const tick of checkpoints.keys())
      if (tick && (tick * 1000) / 120 + start >= from) checkpoints.delete(tick);
    latest = initial;
  }
  return { sample, replace, start, life };
}
export function createSimulation(spec: SimulationSpec) {
  const s = SimulationSchema.parse(spec);
  const particles = Array.from({ length: s.count }, (_, i) => createParticle(s, i));
  return {
    sample(timeMs: number) {
      if (!Number.isFinite(timeMs)) throw new RangeError("Use finite milliseconds.");
      return particles.map((p) => p.sample(Math.max(0, Math.min(s.durationMs, timeMs))));
    },
    replaceInputs(next: Release[]) {
      const parsed = SimulationSchema.parse({ ...s, recordedInputs: next }).recordedInputs;
      let i = 0;
      while (i < parsed.length && JSON.stringify(parsed[i]) === JSON.stringify(s.recordedInputs[i]))
        i++;
      const from = Math.min(parsed[i]?.atMs ?? Infinity, s.recordedInputs[i]?.atMs ?? Infinity);
      if (Number.isFinite(from)) for (const p of particles) p.replace(parsed, from);
      s.recordedInputs = parsed;
    },
  };
}
export function sampleSimulation(spec: SimulationSpec, timeMs: number, recordedInputs?: Release[]) {
  return createSimulation(recordedInputs ? { ...spec, recordedInputs } : spec).sample(timeMs);
}
