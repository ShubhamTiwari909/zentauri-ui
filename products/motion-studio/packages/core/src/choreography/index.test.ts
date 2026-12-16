import { expect, it } from "vitest";
import { compileSequence } from "./index";
import { ProjectSchema, type Project } from "../schema";
import { sampleProject, staggerDelays } from "../sample";
import demo from "../../../fixtures/src/choreography/launch.motionstudio.json" with { type: "json" };
import spec from "../../../fixtures/src/choreography/sequence.json" with { type: "json" };
const source = ProjectSchema.parse(demo);
const clip = { id: "title", trackIds: ["title-y"] };
function bake(items: unknown[], project = source) {
  const result = compileSequence(project, { ...spec, items });
  if (!result.ok) throw Error(JSON.stringify(result.issues));
  return result;
}
function reject(items: unknown[], code: string, project = source) {
  const before = ProjectSchema.parse(project);
  const result = compileSequence(project, { ...spec, items });
  expect(result).toMatchObject({ ok: false, issues: [{ code }] });
  expect(project).toEqual(before);
  return result;
}
it("places overlapping actions and samples every edge including the terminal pose", () => {
  const before = ProjectSchema.parse(source);
  const { sequence, project } = bake(spec.items);
  expect(sequence.placements.map((p) => [p.startMs, p.endMs])).toEqual([
    [0, 1000],
    [700, 1500],
    [1400, 1700],
  ]);
  expect(sequence.durationMs).toBe(1700);
  for (const t of [0, 700, 1000, 1400, 1500, 1700])
    for (const offset of [-1, 0, 1]) {
      const at = t + offset;
      const actual = sampleProject(project, at);
      for (const [id, delay] of [
        ["title", 0],
        ["dashboard", 700],
        ["cta", 1400],
      ] as const)
        expect(actual.get(id)).toEqual(sampleProject(source, at - delay).get(id));
    }
  expect(sampleProject(project, 1700).get("cta")).toEqual({ opacity: 1 });
  expect(source).toEqual(before);
  expect(ProjectSchema.parse(JSON.parse(JSON.stringify(project)))).toEqual(project);
  expect(
    bake([{ ...spec.items[0], durationMs: 2000 }, ...spec.items.slice(1)]).sequence.placements[1]!
      .startMs,
  ).toBe(1400);
});
it("solves forward references, marker labels and previous end once", () => {
  const { project, sequence } = bake([
    { ...clip, after: { id: "cue", progress: 0 } },
    { id: "panel", trackIds: ["panel-x"], previous: true, offsetMs: -100 },
    { id: "cue", label: true, markerId: "beat" },
  ]);
  expect(sequence.placements.map((p) => p.startMs)).toEqual([700, 1600, 700]);
  project.timelines[0]!.markers[0]!.t = 90;
  expect(project.timelines[0]!.tracks[0]!.keyframes[0]!.t).toBe(700);
});
it("multiplies nested rates once and only rounds at emission", () => {
  const { sequence } = bake([
    {
      id: "outer",
      speed: 2,
      items: [{ id: "inner", speed: 2, items: [{ ...clip, durationMs: 600 }] }],
    },
  ]);
  expect(sequence.placements.map((p) => p.endMs)).toEqual([150, 150, 150]);

  expect(
    bake([{ id: "outer", speed: 2, items: [{ ...clip, durationMs: 600 }] }]).sequence.placements[1]!
      .endMs,
  ).toBe(300);
  expect(
    bake([{ id: "outer", durationMs: 1000, items: [{ ...clip, speed: 3 }] }]).sequence
      .placements[1]!.endMs,
  ).toBe(1000);
});
it("mirrors multi-key Bézier and named curves at D minus t", () => {
  const project = ProjectSchema.parse(source);
  project.timelines[0]!.tracks[0]!.keyframes.splice(1, 0, {
    t: 400,
    v: -8,
    ease: [0.25, -0.1, 0.7, 0.8],
  });
  const result = bake([{ ...clip, reverse: true }], project);
  expect(result.sequence.sourceMap[0]!.toMs).toEqual([1000, 600, 0]);
  for (let t = 0; t <= 1000; t += 10)
    expect(sampleProject(result.project, t).get("title")!.y).toBeCloseTo(
      Number(sampleProject(project, 1000 - t).get("title")!.y),
      4,
    );
});
function stagger() {
  const project = ProjectSchema.parse(source);
  const parent = project.elements[1]!;
  project.elements[1] = { ...parent, type: "group" };
  for (let i = 0; i < 4; i++)
    project.elements.push({ ...parent, id: "child-" + i, parentId: parent.id });
  project.timelines[0]!.tracks[1]!.stagger = { each: 100, from: "center" };
  return project;
}
it("uses minimum and maximum child delay and preserves child poses on reversal", () => {
  const project = stagger(),
    track = project.timelines[0]!.tracks[1]!;
  const row = { id: "panel", trackIds: ["panel-x"], atMs: 50 };
  expect(staggerDelays(track.stagger!, 4)).toEqual([150, 50, 50, 150]);
  expect(
    bake(
      [row, { ...clip, after: { id: "panel", progress: 0.5 } }],
      project,
    ).sequence.placements.map((p) => p.startMs),
  ).toEqual([50, 500]);
  expect(bake([row], project).sequence.placements[0]!.endMs).toBe(950);
  reject([{ ...row, atMs: 0 }], "NEGATIVE_TIME", project);
  reject([{ ...row, reverse: true }], "UNSUPPORTED_REVERSE", project);
  track.stagger!.from = "first";
  const result = bake([{ ...row, atMs: 0, reverse: true }], project);
  for (let t = 0; t <= 1100; t += 50)
    for (let i = 0; i < 4; i++) {
      const id = "child-" + i;
      expect(sampleProject(result.project, t).get(id)!.x).toBeCloseTo(
        Number(sampleProject(project, 1100 - t).get(id)!.x),
        4,
      );
    }
});
it("rejects cycles with exact paths, duplicate writers, invalid rates, locks and crossings", () => {
  const cycle = reject(
    [
      { ...clip, after: { id: "b" } },
      { id: "b", label: true, after: { id: "title" } },
    ],
    "SEQUENCE_CYCLE",
  );
  expect(cycle).toMatchObject({ issues: [{ cycle: ["title", "b", "title"] }] });
  reject([clip, clip], "DUPLICATE_ID");
  reject([clip, { ...clip, id: "x" }], "DUPLICATE_TRACK");
  reject([{ ...clip, offsetMs: -1 }], "NEGATIVE_TIME");
  reject([{ ...clip, after: { id: "missing" } }], "UNKNOWN_ANCHOR");
  reject([{ ...clip, speed: Infinity }], "INVALID_CLIP");
  reject([{ ...clip, speed: 3000 }], "KEY_COLLISION");
  reject([{ ...clip, rangeMs: [1000, 1000] }], "KEY_COLLISION");
  reject([{ ...clip, plays: 3 }], "INVALID_CLIP");
  const locked = ProjectSchema.parse(source);
  locked.elements[0]!.locked = true;
  reject([clip], "LOCKED_LAYER", locked);
  let node: unknown = clip;
  for (let i = 0; i < 8; i++) node = { id: "g" + i, items: [node] };
  reject([node], "SEQUENCE_LIMIT");
});
it("delegates complete load playback and refuses partial loops and reversed springs", () => {
  const playback = { plays: 3, direction: "alternate", gapMs: 20 };
  expect(compileSequence(source, { ...spec, playback })).toMatchObject({
    ok: true,
    sequence: { durationMs: 5140 },
  });
  expect(compileSequence(source, { ...spec, items: [clip], playback })).toMatchObject({
    ok: false,
    issues: [{ code: "UNSUPPORTED_PLAYBACK" }],
  });
  const p: Project = ProjectSchema.parse(source);
  p.timelines[0]!.tracks[0]!.keyframes[0]!.ease = {
    type: "spring",
    stiffness: 100,
    mass: 1,
    damping: 10,
  };
  reject([{ ...clip, reverse: true }], "UNSUPPORTED_REVERSE", p);
});
it("retains track offsets within a stretched group and preserves untouched keys", () => {
  const project = ProjectSchema.parse(source);
  const intro = project.timelines[0]!;
  intro.tracks[1]!.keyframes[0]!.t = 200;
  const { project: output } = bake(
    [{ ...clip, trackIds: ["title-y", "panel-x"], atMs: 125, durationMs: 500 }],
    project,
  );
  expect(output.timelines[0]!.tracks.map((t) => t.keyframes.map((k) => k.t))).toEqual([
    [125, 625],
    [225, 525],
    [0, 300],
  ]);
  intro.tracks[0]!.keyframes.splice(1, 0, { t: 200, v: -10 }, { t: 400, v: -6 });
  const partial = bake([{ ...clip, rangeMs: [200, 400], atMs: 300 }], project);
  expect(partial.project.timelines[0]!.tracks[0]!.keyframes.map((k) => k.t)).toEqual([
    0, 300, 500, 1000,
  ]);
});
it("bounds total rows and key expansion before baking", () => {
  reject(
    Array.from({ length: 257 }, (_, i) => ({ id: "row" + i, label: true })),
    "INVALID_SEQUENCE",
  );
  const project = stagger();
  project.timelines[0]!.tracks[1]!.keyframes = Array.from({ length: 5001 }, (_, i) => ({
    t: i,
    v: 1,
  }));
  reject([{ id: "group", trackIds: ["panel-x"], atMs: 50 }], "SEQUENCE_LIMIT", project);
});
it("keeps the alternate entrance safety check when playback is composed", () => {
  const project = ProjectSchema.parse(source);
  project.timelines[0]!.tracks[2]!.keyframes.push({ t: 400, v: 0 });
  expect(
    compileSequence(project, { ...spec, playback: { plays: 2, direction: "alternate" } }),
  ).toMatchObject({ ok: false, issues: [{ code: "INVALID_PROJECT" }] });
});
