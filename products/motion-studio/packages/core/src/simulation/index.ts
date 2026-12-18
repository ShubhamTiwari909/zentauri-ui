import { z } from "zod";
import type { MotionElement, Timeline } from "../schema";
import { createParticle, SimulationSchema, type Body } from "./physics";
export {
  recordedReleases,
  SimulationSchema,
  createSimulation,
  sampleSimulation,
  type Body,
  type Release,
  type SimulationSpec,
} from "./physics";

export const BakeSimulationSchema = z.strictObject({
  op: z.literal("bakeSimulation"),
  spec: SimulationSchema,
  id: z
    .string()
    .regex(/^[a-z][a-z0-9-]{0,47}$/)
    .default("simulation"),
  origin: z
    .tuple([z.number().min(-10000).max(10000), z.number().min(-10000).max(10000)])
    .default([0, 0]),
  quality: z.enum(["standard", "fine"]).default("standard"),
  keyBudget: z.number().int().min(1).max(20000).default(20000),
  /** Fades each layer out over this long after the simulation ends (0 keeps its final pose). */
  fadeOutMs: z.number().int().min(0).max(5000).default(0),
});
type Point = Pick<Body, "x" | "y" | "opacity"> & { t: number };
export class SimulationError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
function errors(a: Point, b: Point, p: Point) {
  const f = (p.t - a.t) / (b.t - a.t);
  const delta = (k: "x" | "y" | "opacity") => Math.abs(p[k] - (a[k] + (b[k] - a[k]) * f));
  return { position: Math.hypot(delta("x"), delta("y")), opacity: delta("opacity") };
}
// Reduce in time space, preserving both channels at turns and collision boundaries.
function reduce(points: Point[], anchors: Set<number>, tolerance: number) {
  const keep = new Set([0, points.length - 1]);
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]!,
      a = points[i - 1]!,
      b = points[i + 1]!;
    if (
      anchors.has(p.t) ||
      (["x", "y", "opacity"] as const).some(
        (k) => (p[k] - a[k]) * (b[k] - p[k]) < 0 || (p[k] !== a[k] && p[k] === b[k]),
      )
    )
      keep.add(i);
  }
  const fixed = [...keep].sort((a, b) => a - b);
  const stack: [number, number][] = [];
  for (let i = 1; i < fixed.length; i++) stack.push([fixed[i - 1]!, fixed[i]!]);
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let worst = 1,
      at = -1;
    for (let i = a + 1; i < b; i++) {
      const err = errors(points[a]!, points[b]!, points[i]!);
      const score = Math.max(err.position / tolerance, err.opacity / 0.006);
      if (score > worst) {
        worst = score;
        at = i;
      }
    }
    if (at !== -1) {
      keep.add(at);
      stack.push([a, at], [at, b]);
    }
  }
  return [...keep].sort((a, b) => a - b).map((i) => points[i]!);
}
export type SimulationReport = {
  layers: number;
  keys: number;
  bytes: number;
  positionError: number;
  opacityError: number;
  impacts: { target: string; timeMs: number; axis: "x" | "y" }[];
};
export function bakeSimulation(
  request: z.input<typeof BakeSimulationSchema>,
  signal?: { readonly aborted: boolean },
): { elements: MotionElement[]; timeline: Timeline; report: SimulationReport } {
  const {
    id,
    spec: s,
    quality,
    origin,
    keyBudget,
    fadeOutMs,
  } = BakeSimulationSchema.parse(request);
  const elements: MotionElement[] = [];
  const timeline: Timeline = {
    id,
    name: "Simulation - " + s.kind,
    trigger: { type: "load" },
    tracks: [],
    markers: [],
  };
  const impacts: { target: string; timeMs: number; axis: "x" | "y" }[] = [];
  let keys = 0,
    positionError = 0,
    opacityError = 0;
  const burst = s.kind === "confetti";
  const budget = () => {
    throw new SimulationError(
      "SIMULATION_BUDGET",
      "Key budget exceeded. Reduce particles or duration.",
    );
  };
  if (s.count * 4 > keyBudget) budget();
  const check = () => {
    if (signal?.aborted) throw new SimulationError("SIMULATION_CANCELLED", "Bake interrupted.");
  };
  const tolerance = quality === "fine" ? 0.12 : 0.32;
  for (let i = 0; i < s.count; i++) {
    check();
    const particle = createParticle(s, i),
      target = id + "-" + (i + 1);
    const start = particle.start,
      end = burst ? start + particle.life : s.durationMs;
    const anchors = new Set([
      0,
      s.durationMs,
      start,
      start + 30,
      end - 60,
      end,
      ...s.recordedInputs.map((r) => r.atMs),
    ]);
    const probes: number[] = [];
    const last = particle.sample(s.durationMs, (hit) => {
      const t = hit.time + start;
      if (impacts.length >= 20000) budget();
      impacts.push({ target, timeMs: t, axis: hit.axis });
      anchors.add(Math.floor(t));
      anchors.add(Math.ceil(t));
      probes.push(t);
    });
    const size = s.count === 1 ? 24 : 10;
    elements.push({
      id: target,
      name: s.kind + " " + (i + 1),
      type: burst ? "rect" : "ellipse",
      frame: { x: origin[0] - size / 2, y: origin[1] - size / 2, width: size, height: size },
      style: { backgroundColor: last.color },
    });
    const times = new Set([...anchors].filter((t) => t >= 0 && t <= s.durationMs));
    for (let t = start; t <= end; t += 4) times.add(t);
    const point = (t: number): Point => {
      const { x, y, opacity } = particle.sample(t);
      return { x, y, opacity, t };
    };
    const points = [...times].sort((a, b) => a - b).map(point);
    const retained = reduce(points, anchors, tolerance);
    const properties: ("x" | "y" | "opacity")[] = ["x", "y"];
    if (burst || start) properties.push("opacity");
    for (const property of properties) {
      const values = property === "opacity" ? retained.filter((p) => anchors.has(p.t)) : retained;
      keys += values.length;
      if (keys > keyBudget) budget();
      timeline.tracks.push({
        id: target + "-" + property,
        target,
        property,
        keyframes: values.map((p) => ({ t: p.t, v: p[property] })),
      });
    }
    if (fadeOutMs) {
      // A baked layer otherwise holds its last pose, and visibility, for the rest of the piece.
      const existing = timeline.tracks.find((t) => t.id === target + "-opacity");
      const faded = { t: s.durationMs + fadeOutMs, v: 0 };
      keys += existing ? 1 : 2;
      if (keys > keyBudget) budget();
      if (!existing)
        timeline.tracks.push({
          id: target + "-opacity",
          target,
          property: "opacity",
          keyframes: [{ t: s.durationMs, v: 1 }, faded],
        });
      else if (existing.keyframes.at(-1)!.v !== 0) existing.keyframes.push(faded);
    }
    // Verify dense independent probes, including exact impacts between millisecond keys.
    for (let t = start; t < end; t += 2) probes.push(t);
    probes.push(...times);
    let j = 1;
    for (const t of probes.sort((a, b) => a - b)) {
      if (t % 128 === 0) check();
      while (j < retained.length - 1 && retained[j]!.t < t) j++;
      const err = errors(retained[j - 1]!, retained[j]!, point(t));
      positionError = Math.max(positionError, err.position);
      opacityError = Math.max(opacityError, err.opacity);
    }
    if (positionError > 0.5 || opacityError > 0.01)
      throw new SimulationError(
        "SIMULATION_ACCURACY",
        "Motion exceeds bake tolerance. Reduce speed or radius.",
      );
  }
  const bytes = JSON.stringify({ elements, timeline }).length;
  return {
    elements,
    timeline,
    report: { layers: elements.length, keys, bytes, positionError, opacityError, impacts },
  };
}
