import { it, expect } from "vitest";
import {
  loadProject,
  planOperations,
  ProjectSchema,
  projectDuration,
  projectDepth,
  localPoint,
} from "../index";
import flip from "../../../../examples/depth/card-flip.motionstudio.json" with { type: "json" };
import iso from "../../../../examples/depth/isometric.motionstudio.json" with { type: "json" };

it("keeps v10 flat, rejects depth in old documents and supports explicit removal", () => {
  const project = ProjectSchema.parse(flip);
  expect(projectDuration(project)).toBe(1400);
  expect(loadProject({ ...flip, schemaVersion: 10 }).ok).toBe(false);
  const legacy = loadProject({ ...flip, depth: undefined, schemaVersion: 10 });
  if (!legacy.ok) throw legacy.error;
  const result = planOperations(project, [{ op: "setDepth", depth: null }]);
  if (!result.ok) throw Error("Removal failed");
  expect(result.project).toEqual(legacy.project);
  expect(project.depth).toBeDefined();
});
it("rejects unsafe camera moves, duplicate owners, and singular scales before commit", () => {
  const base = ProjectSchema.parse(iso);
  const depth = base.depth!;
  for (const value of [
    { ...depth, camera: { perspectivePx: -1 } },
    { ...depth, camera: { zoom: 0 } },
    { ...depth, camera: { to: { dolly: 780 } } },
    { ...depth, layers: [{ id: "deck", rotateY: 0, to: { rotateY: 180 }, translateZ: 640 }] },
    { ...depth, layers: [{ id: "title" }, { id: "title" }] },
    { ...depth, layers: [{ id: "ghost" }] },
    { ...depth, layers: [{ id: "title", backface: "hidden" }] },
    { ...depth, layers: [{ id: "title", tiltDeg: 5 }] },
  ])
    expect(planOperations(base, [{ op: "setDepth", depth: value }]).ok).toBe(false);
  const track = base.timelines[0]!.tracks[0]!;
  track.property = "scale";
  track.keyframes[0]!.v = 0;
  expect(ProjectSchema.safeParse(base).success).toBe(false);
});
it("rejects flattening ancestors, permits isolated leaf paint and respects locked layers", () => {
  const base = ProjectSchema.parse(iso);
  for (const style of [
    { opacity: 0.8 },
    { filter: { blur: 3 } },
    { backdropBlur: 4 },
    { blendMode: "multiply" },
  ]) {
    base.elements[0]!.style = style as (typeof base.elements)[number]["style"];
    expect(ProjectSchema.safeParse(base).success).toBe(false);
  }
  base.elements[0]!.style = {};
  base.elements[1]!.style = { filter: { blur: 1 } };
  expect(ProjectSchema.safeParse(base).success).toBe(true);
  base.elements[0]!.locked = true;
  expect(planOperations(base, [{ op: "setDepth", depth: null }]).ok).toBe(false);
});
it("inverts nested projection at each sampled pose and reports edge-on faces", () => {
  const project = ProjectSchema.parse(iso);
  for (let t = 0; t <= 1400; t += 20) {
    const title = projectDepth(project, t).find((p) => p.id === "title")!;
    const corner = title.points[2]!;
    const hit = localPoint(title.matrix, corner.x, corner.y);
    expect(hit.x).toBeCloseTo(308, 8);
    expect(hit.y).toBeCloseTo(56, 8);
    expect(title.planeDistance).toBeGreaterThan(40);
  }
  expect(projectDepth(ProjectSchema.parse(flip), 700).every((f) => f.hidden)).toBe(true);
});
it("names the track that conflicts with depth and says how to resolve it", () => {
  const depth = ProjectSchema.parse(iso).depth!;
  const base = ProjectSchema.parse({ ...iso, depth: undefined });
  const target = base.elements[0]!;
  base.timelines[0]!.tracks.push({
    id: "extra-blur",
    target: target.id,
    property: "blur",
    keyframes: [
      { t: 0, v: 8 },
      { t: 400, v: 0 },
    ],
  });
  expect(ProjectSchema.safeParse(base).success).toBe(true);
  const result = planOperations(base, [{ op: "setDepth", depth }]);
  expect(result.ok).toBe(false);
  if (result.ok) return;
  const issue = result.issues.find((i) => i.path === "depth.extra-blur");
  expect(issue?.message).toContain(`"extra-blur" animates blur on "${target.id}"`);
  expect(issue?.suggestion).toContain("own project");
});
