import { expect, it } from "vitest";
import { bakeSimulation, createSimulation, type SimulationSpec } from "./index";
import { sampleTrack } from "../sample";
import { ProjectSchema } from "../schema";
const base = { version: 1, kind: "bounce", seed: 42, durationMs: 1500 } as const;
it.each(["bounce", "orbit", "spring", "confetti", "wave", "noise", "inertia"] as const)(
  "bounds independent subframe error for %s",
  (kind) => {
    const spec: SimulationSpec = { ...base, kind, count: kind === "orbit" ? 30 : 3, spawnMs: 120 };
    const sim = createSimulation(spec);
    const { timeline, elements, report } = bakeSimulation({ op: "bakeSimulation", spec });
    ProjectSchema.parse({
      schemaVersion: 11,
      project: { name: "Test", width: 640, height: 400 },
      elements,
      timelines: [timeline],
    });
    if (kind === "bounce") expect(report.impacts[0]!.timeMs).toBeCloseTo(Math.sqrt(0.5) * 1000, 8);
    if (kind === "confetti") expect(sim.sample(1500).every((p) => p.opacity === 0)).toBe(true);
    let max = 0,
      alpha = 0;
    const tracks = elements.map((e) => timeline.tracks.filter((t) => t.target === e.id));
    for (let t = 0.375; t < 1500; t += 2.5)
      sim.sample(t).forEach((p, i) => {
        const [x, y, o] = tracks[i]!;
        max = Math.max(
          max,
          Math.hypot(p.x - Number(sampleTrack(x!, t)), p.y - Number(sampleTrack(y!, t))),
        );
        alpha = Math.max(alpha, Math.abs(p.opacity - (o ? Number(sampleTrack(o, t)) : 1)));
      });
    expect(max).toBeLessThanOrEqual(0.5);
    expect(alpha).toBeLessThanOrEqual(0.01);
  },
);
it("stops before oversized work or cancellation and rejects unrecorded forces", () => {
  const req = { op: "bakeSimulation", spec: base } as const;
  expect(() => bakeSimulation({ ...req, keyBudget: 5 })).toThrow("budget");
  expect(() => bakeSimulation(req, { aborted: true })).toThrow("interrupted");
  expect(() => bakeSimulation({ ...req, spec: { ...base, durationMs: 10001 } })).toThrow();
  expect(() =>
    bakeSimulation({ ...req, spec: { ...base, live: true } as SimulationSpec }),
  ).toThrow();
});

it("fades layers out after the simulation only when asked, without changing the default bake", () => {
  const spec: SimulationSpec = { version: 1, kind: "orbit", seed: 7, durationMs: 1200, count: 4 };
  const plain = bakeSimulation({ op: "bakeSimulation", spec });
  const none = bakeSimulation({ op: "bakeSimulation", spec, fadeOutMs: 0 });
  expect(none.timeline).toEqual(plain.timeline);
  expect(plain.timeline.tracks.some((t) => t.property === "opacity")).toBe(false);

  const faded = bakeSimulation({ op: "bakeSimulation", spec, fadeOutMs: 400 });
  const opacity = faded.timeline.tracks.filter((t) => t.property === "opacity");
  expect(opacity).toHaveLength(4);
  for (const track of opacity)
    expect(track.keyframes).toEqual([
      { t: 1200, v: 1 },
      { t: 1600, v: 0 },
    ]);
  expect(faded.report.keys).toBe(plain.report.keys + 8);
  ProjectSchema.parse({
    schemaVersion: 11,
    project: { name: "Fade", width: 640, height: 400 },
    elements: faded.elements,
    timelines: [faded.timeline],
  });
});

it("extends a layer's own opacity track instead of adding a second one", () => {
  const spec: SimulationSpec = {
    version: 1,
    kind: "confetti",
    seed: 3,
    durationMs: 1500,
    count: 2,
  };
  const plain = bakeSimulation({ op: "bakeSimulation", spec });
  const faded = bakeSimulation({ op: "bakeSimulation", spec, fadeOutMs: 300 });
  expect(faded.timeline.tracks).toHaveLength(plain.timeline.tracks.length);
});
