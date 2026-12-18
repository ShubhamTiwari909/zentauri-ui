import { expect, it } from "vitest";
import {
  recordedReleases,
  createSimulation,
  sampleSimulation,
  type SimulationSpec,
} from "./physics";
export const bounce = {
  version: 1,
  kind: "bounce",
  seed: 42,
  durationMs: 1500,
  stepHz: 120,
  initial: { x: 0, y: 0, vx: 100, vy: 0 },
  gravityY: 800,
  floorY: 200,
  restitution: 0.5,
} as const;
it("reproduces 750 ms directly, forward and backward across frame rates", () => {
  const direct = sampleSimulation(bounce, 750);
  for (const hz of [24, 60, 144]) {
    const sim = createSimulation(bounce);
    for (let i = 0; i < 0.75 * hz; i++) sim.sample((i * 1000) / hz);
    expect(sim.sample(750)).toEqual(direct);
    sim.sample(1500);
    expect(sim.sample(750)).toEqual(direct);
    for (const t of [0, 750, 1270.35, 120, 599.3, 2000, -1])
      expect(sim.sample(t)).toEqual(sampleSimulation(bounce, t));
  }
  const p = sampleSimulation(bounce, 500)[0]!;
  expect(p.x).toBeCloseTo(50, 9);
  expect(p.y).toBeCloseTo(100, 9);
  const impact = Math.sqrt(0.5),
    d = 0.75 - impact;
  expect(direct[0]!.y).toBeCloseTo(200 - 400 * impact * d + 400 * d * d, 9);
});
it("loses energy on impact, stays bounded and rests", () => {
  const sim = createSimulation({ ...bounce, durationMs: 10000, walls: [0, 30] });
  let energy = 160000;
  for (let t = 0; t <= 10000; t += 7) {
    const { y, vy, x } = sim.sample(t)[0]!;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThanOrEqual(30);
    expect(y).toBeLessThanOrEqual(200);
    const e = (vy * vy) / 2 + 800 * (200 - y);
    expect(e).toBeLessThanOrEqual(energy + 1e-6);
    energy = e;
  }
  expect(sim.sample(10000)[0]).toMatchObject({ y: 200, vy: 0 });
});
it("invalidates from edited release and keeps streams stable", () => {
  const spec: SimulationSpec = { ...bounce, kind: "inertia", force: { x: 0, y: 0, strength: -20 } };
  const sim = createSimulation(spec);
  sim.sample(1500);
  const events = [{ atMs: 450, vx: -100, vy: 20 }];
  sim.replaceInputs(events);
  expect(sim.sample(1500)).toEqual(sampleSimulation(spec, 1500, events));
  sim.replaceInputs([]);
  expect(sim.sample(1500)).toEqual(sampleSimulation(spec, 1500));
  const confetti = { ...bounce, kind: "confetti", count: 30 } as const;
  expect(sampleSimulation(confetti, 500)[0]).toEqual(
    sampleSimulation({ ...confetti, count: 1 }, 500)[0],
  );
  expect(() => createSimulation({ ...bounce, count: 201 })).toThrow();
  expect(() => createSimulation({ ...bounce, kind: "orbit", recordedInputs: events })).toThrow();
});
it("converts R10 drags to bounded momentum and respects cancellation", () => {
  const down = { type: "down", at: 0, x: 0, y: 0, id: 1 } as const;
  const events = recordedReleases([down, { ...down, type: "up", x: 40, y: 500, at: 100 }]);
  expect(events).toEqual([{ atMs: 100, vx: 400, vy: 1500 }]);
  expect(
    recordedReleases([down, { ...down, type: "cancel", at: 80 }, { ...down, type: "up", at: 100 }]),
  ).toEqual([]);
  expect(sampleSimulation({ ...bounce, kind: "inertia" }, 100, events)[0]).toMatchObject({
    vx: 400,
    vy: 1500,
  });
});
