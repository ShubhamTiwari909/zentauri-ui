import { expect, it } from "vitest";
import {
  loadProject,
  planOperations,
  ProjectSchema,
  sampleTrack,
  staticCss,
  EffectStyleSchema,
  coverRadius,
  TrackSchema,
} from "../index";
const base = ProjectSchema.parse({
  schemaVersion: 11,
  project: { name: "Reveal", width: 400, height: 300 },
  elements: [
    {
      id: "product",
      name: "Product",
      type: "rect",
      frame: { x: 0, y: 0, width: 400, height: 300 },
    },
  ],
  timelines: [{ id: "intro", name: "Intro", trigger: { type: "load" }, tracks: [] }],
});
const op = {
  op: "applyEffect",
  timelineId: "intro",
  target: "product",
  effect: "circleReveal",
  durationMs: 800,
};
it("holds an editable local mask across migration and save", () => {
  const old = loadProject({ ...base, schemaVersion: 8 });
  if (!old.ok) throw old.error;
  const plan = planOperations(old.project, [op]);
  if (!plan.ok) throw Error(JSON.stringify(plan.issues));
  const track = plan.project.timelines[0]!.tracks[0]!;
  expect([0, 200, 400, 600, 800].map((t) => sampleTrack(track, t))).toEqual([
    0, 62.5, 125, 187.5, 250,
  ]);
  expect(loadProject(JSON.parse(JSON.stringify(plan.project)))).toEqual({
    ok: true,
    project: plan.project,
  });
  expect(loadProject({ ...plan.project, schemaVersion: 8 }).ok).toBe(false);
  expect(coverRadius(400, 300, [25, 75])).toBe(375);
  expect(old.project).toEqual(base);
});
it("rejects bad ownership and locked layers atomically", () => {
  for (const next of [
    op,
    { ...op, effect: "imageWipe" },
    { ...op, effect: "gradientText" },
    { ...op, radiusPx: [-1, 25] },
    { ...op, css: "none" },
    { ...op, target: "unknown" },
  ])
    expect(planOperations(base, [op, next]).ok).toBe(false);
  const locked = ProjectSchema.parse(base);
  locked.elements[0]!.locked = true;
  expect(planOperations(locked, [op])).toMatchObject({
    ok: false,
    issues: [{ code: "LOCKED_LAYER" }],
  });
  for (const property of ["scaleX", "scaleY", "dashOffset"])
    expect(TrackSchema.shape.property.safeParse(property).success).toBe(false);
  expect(base.timelines[0]!.tracks).toHaveLength(0);
});
it("bounds eased output, validates stops, alpha, polygons and stroke widths", () => {
  const track = {
    id: "a",
    property: "strokeWidth",
    target: "product",
    keyframes: [
      { t: 0, v: 0, ease: [0.3, 3, 0.7, 3] },
      { t: 100, v: 200 },
    ],
  };
  expect(sampleTrack(TrackSchema.parse(track), 50)).toBe(200);
  const path = { ...base.elements[0], type: "path", d: "M0 0 L1 1", viewBox: [0, 0, 1, 1] };
  const scene = (v: number) =>
    ProjectSchema.safeParse({
      ...base,
      elements: [path],
      timelines: [{ ...base.timelines[0], tracks: [{ ...track, keyframes: [{ t: 0, v }] }] }],
    });
  expect(scene(-1).success).toBe(false);
  expect(scene(0.25).success).toBe(true);
  const p = [
    [0, 0],
    [100, 0],
    [0, 100],
  ];
  expect(EffectStyleSchema.safeParse({ polygonMix: [p, [...p, [100, 100]]] }).success).toBe(false);
  const stops = [
    { at: 0, color: "#ff330080" },
    { at: 100, color: "#ff0" },
  ];
  const gradient = { angle: 350, stops };
  expect(
    EffectStyleSchema.safeParse({ gradientMix: [gradient, { angle: 10, stops: stops.slice(1) }] })
      .success,
  ).toBe(false);
  const effects = EffectStyleSchema.parse({ gradientMix: [gradient, { ...gradient, angle: 370 }] });
  const css = staticCss({ ...base.elements[0]!, style: { effects } }, new Set(["gradientMix"]));
  expect(JSON.stringify(css)).toContain("20deg");
  expect(JSON.stringify(css)).not.toMatch(/NaN|undefined/);
});

it.each([
  "circleReveal",
  "glassReveal",
  "spotlight",
  "gradientText",
  "imageWipe",
  "strokeDraw",
  "liftShadow",
  "polygonReveal",
])("round trips the %s preset with independent keys", (effect) => {
  const project = ProjectSchema.parse({
    ...base,
    elements: [
      {
        ...base.elements[0],
        ...(effect === "gradientText"
          ? { type: "text", content: "Studio" }
          : effect === "strokeDraw"
            ? { type: "path", viewBox: [0, 0, 100, 100], d: "M0 0 L90 90" }
            : {}),
      },
    ],
  });
  const result = planOperations(project, [{ ...op, effect, startMs: 75 }]);
  if (!result.ok) throw Error(JSON.stringify(result.issues));
  const tracks = result.project.timelines[0]!.tracks;
  expect(tracks.length).toBeGreaterThan(0);
  for (const track of tracks) expect(track.keyframes.map((k) => k.t)).toEqual([75, 875]);
  expect(loadProject(JSON.parse(JSON.stringify(result.project)))).toEqual({
    ok: true,
    project: result.project,
  });
  expect(project.elements[0]!.style).toEqual({});
});
