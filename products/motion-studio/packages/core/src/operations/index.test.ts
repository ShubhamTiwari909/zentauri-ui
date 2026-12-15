import { expect, it } from "vitest";
import { ProjectSchema } from "../schema";
import { sampleProject, timelineDuration } from "../sample";
import { planOperations, canonicalJson } from "./index";

const source = ProjectSchema.parse({
  schemaVersion: 7,
  project: { name: "Demo", width: 200, height: 100 },
  elements: [
    { id: "card", type: "rect", name: "Card", frame: { x: 0, y: 0, width: 50, height: 50 } },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      markers: [{ id: "start", label: "Start", t: 200 }],
      tracks: [
        {
          id: "fade",
          target: "card",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0 },
            { t: 300, v: 0.5 },
            { t: 600, v: 1 },
          ],
        },
        {
          id: "rise",
          target: "card",
          property: "y",
          keyframes: [
            { t: 0, v: 50 },
            { t: 600, v: 0 },
          ],
        },
      ],
    },
    { id: "other", name: "Other", trigger: { type: "load" }, tracks: [] },
  ],
});
const scale = { op: "scaleTime", timelineId: "intro", factor: 1.5 };
it("preserves the source and compares absolute time and progress", () => {
  const result = planOperations(source, [scale]);
  if (!result.ok) throw Error(JSON.stringify(result.issues));
  const timeline = result.project.timelines[0]!;
  expect(timeline.tracks[0]!.keyframes.map((k) => k.t)).toEqual([0, 450, 900]);
  expect(timeline.markers[0]!.t).toBe(300);
  expect(result.project.timelines[1]).toEqual(source.timelines[1]);
  const opacity = (p: typeof source, t: number) => sampleProject(p, t).get("card")!.opacity;
  expect(opacity(source, 300)).toBe(0.5);
  expect(opacity(result.project, 300)).toBeCloseTo(1 / 3);
  expect(opacity(result.project, 450)).toBe(0.5);
});
it("anchors a cross-track selection once and resolves subsequent operations against the result", () => {
  const result = planOperations(source, [
    {
      ...scale,
      keys: [
        { trackId: "fade", t: 300 },
        { trackId: "rise", t: 600 },
      ],
    },
    { op: "setTransform", trackId: "rise", atMs: 750, value: 7 },
    {
      op: "setEase",
      trackId: "rise",
      atMs: 0,
      ease: { type: "spring", stiffness: 100, damping: 10, mass: 1 },
    },
  ]);
  if (!result.ok) throw Error(JSON.stringify(result.issues));
  expect(result.project.timelines[0]!.tracks[1]!.keyframes[1]).toEqual({ t: 750, v: 7 });
  expect(result.project.timelines[0]!.markers[0]!.t).toBe(200);
});
it("rejects rounding, crossing, bad references and invalid triggers without partial edits", () => {
  const original = canonicalJson(source);
  for (const op of [
    { ...scale, factor: 0.0001 },
    { ...scale, factor: 1e5 },
    { ...scale, factor: 1e25 },
    {
      ...scale,
      keys: [
        { trackId: "rise", t: 0 },
        { trackId: "fade", t: 300 },
      ],
      factor: 3,
    },
    { ...scale, keys: [{ trackId: "rise", t: 2 }] },
    { op: "setTrigger", timelineId: "intro", trigger: { type: "hover", target: "missing" } },
  ]) {
    expect(
      planOperations(source, [{ op: "setEase", trackId: "rise", atMs: 0, ease: "easeIn" }, op]).ok,
    ).toBe(false);
  }
  expect(canonicalJson(source)).toBe(original);
});
it("protects locked layers", () => {
  const project = ProjectSchema.parse(source);
  project.elements[0]!.locked = true;
  expect(planOperations(project, [scale])).toMatchObject({
    ok: false,
    issues: [{ code: "LOCKED_LAYER" }],
  });
});
it("keeps stable ordering for request and candidate digests", () => {
  expect(canonicalJson({ z: [2, 1], a: { b: 1, a: 2 } })).toBe('{"a":{"a":2,"b":1},"z":[2,1]}');
});
it("scales stagger and computes the actual last child end, rejecting out-of-range delays", () => {
  const card = source.elements[0]!;
  const group = ProjectSchema.parse({
    ...source,
    elements: [
      { ...card, type: "group" },
      ...["a", "b"].map((id) => ({ ...card, id, parentId: "card" })),
    ],
    timelines: [
      {
        ...source.timelines[0],
        tracks: [{ ...source.timelines[0]!.tracks[0], stagger: { each: 80, from: "first" } }],
      },
    ],
  });
  const result = planOperations(group, [scale]);
  if (!result.ok) throw Error(JSON.stringify(result.issues));
  expect(timelineDuration(result.project.timelines[0]!, result.project)).toBe(1020);
  expect(planOperations(group, [{ ...scale, factor: 100 }]).ok).toBe(false);
});

it("validates extension results and never replaces a built-in with caller code", () => {
  const handlers = new Map([
    [
      "move",
      (draft: typeof source) => {
        draft.timelines[0]!.tracks[0]!.keyframes[0]!.v = 2;
        return undefined;
      },
    ],
  ]);
  expect(planOperations(source, [{ op: "move" }], handlers)).toMatchObject({
    ok: false,
    issues: [{ code: "INVALID_PROJECT" }],
  });
  expect(source.timelines[0]!.tracks[0]!.keyframes[0]!.v).toBe(0);
  expect(
    planOperations(source, [{ ...scale, factor: 0 }], new Map([["scaleTime", () => undefined]])),
  ).toMatchObject({ ok: false });
});
