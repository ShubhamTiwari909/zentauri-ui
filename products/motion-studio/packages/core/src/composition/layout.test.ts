import { it, expect } from "vitest";
import fixture from "../../../fixtures/src/composition/hero.json" with { type: "json" };
import { sceneBriefSchema, estimatedMetrics } from "./brief";
import { layout } from "./layout";
const brief = sceneBriefSchema.parse(fixture);
it("compiles two static v8 hero artboards and migrates them", () => {
  for (const [width, expected, gutter] of [
    [375, 335, 20],
    [1440, 624, 80],
  ] as const) {
    const { legacy, project, rules } = layout(brief, [width, 900], 0, estimatedMetrics);
    expect(legacy.schemaVersion).toBe(8);
    expect(project.timelines).toEqual([]);
    expect(rules).toMatchObject({ column: expected, gutter, gap: 32 });
  }
});
it("switches margins and columns at the declared boundaries", () => {
  for (const width of [599, 600, 959, 960]) {
    const { rules } = layout(brief, [width, 1024], 0, estimatedMetrics);
    expect(rules.gutter).toBe(width < 600 ? 20 : width < 960 ? 40 : 80);
    expect(rules.columns).toBe(width < 960 ? 1 : 2);
  }
});

import { composeScenes, planScene } from "./index";
import { ProjectSchema } from "../schema";
const empty = ProjectSchema.parse({
  ...layout(brief, [375, 812], 0, estimatedMetrics).project,
  elements: [],
});
const request = { op: "composeScene", mode: "layout", brief } as const;
it("keeps role IDs, copy and fingerprints deterministic across templates", () => {
  for (const template of ["hero", "feature-grid", "product-showcase", "cta"] as const) {
    const roles = {
      title: "你好世界",
      body: "تصميم متحرك",
      action: "ابدأ",
      ...(template === "feature-grid"
        ? { features: ["First", "Second", "Third"] }
        : template === "cta"
          ? {}
          : { visual: "dashboard" as const }),
    };
    const input = { ...request, brief: { ...brief, template, roles } };
    const scenes = composeScenes(empty, input);
    expect(scenes).toHaveLength(6);
    expect(scenes).toEqual(composeScenes(empty, input));
    for (const candidate of scenes) {
      expect(candidate.roleMap).toEqual(scenes[0]!.roleMap);
      expect(candidate.findings).toEqual([]);
      expect(candidate.project.elements.map((e) => e.id)).toEqual(
        scenes[0]!.project.elements.map((e) => e.id),
      );
    }
  }
});
it("preserves locked layers, local coordinates, absolute values, and timing", () => {
  const project = composeScenes(empty, request)[0]!.project;
  const action = project.elements.find((el) => el.id === "scene-action")!;
  action.frame.x = 800;
  action.locked = true;
  const tracks = ["x", "y"].map((property, i) => ({
    id: "move-" + i,
    property,
    target: "scene-bar-0",
    keyframes: [
      { t: 0, v: 100 },
      { t: 500, v: 0 },
    ],
  }));
  const original = ProjectSchema.parse({
    ...project,
    timelines: [{ id: "intro", name: "Intro", trigger: { type: "load" }, tracks }],
  });
  const fit = { ...request, mode: "fit" as const, brief: { ...brief, relativeTracks: ["move-0"] } };
  const mobile = composeScenes(original, fit)[4]!;
  expect(mobile.project.elements.find((el) => el.id === action.id)).toEqual(action);
  expect(mobile.findings.some((f) => f.code === "OFF_SCREEN" && f.role === "action")).toBe(true);
  expect(mobile.project.timelines[0]!.tracks[0]!.keyframes[0]!.v).toBeCloseTo((100 * 335) / 624);
  expect(mobile.project.timelines[0]!.tracks[1]).toEqual(original.timelines[0]!.tracks[1]);
  expect(mobile.project.timelines[0]!.tracks[0]!.keyframes[1]!.t).toBe(500);
  expect(
    composeScenes(original, { ...fit, brief: { ...fit.brief, pinned: ["scene-visual"] } })[4]!
      .project.timelines,
  ).toEqual(original.timelines);
  expect(planScene(original, { ...request, replace: true }).ok).toBe(false);
});
it("flags long unbroken text, scale, contrast and off-screen motion without clipping copy", () => {
  const title = "W".repeat(120);
  const input = {
    ...request,
    brief: {
      ...brief,
      roles: { ...brief.roles, title },
      brand: { ...brief.brand, accent: "#ffffff", typeScale: 2 },
    },
  };
  const candidate = composeScenes(empty, input)[4]!;
  expect(candidate.findings).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ code: "LOW_CONTRAST", role: "action" }),
      expect.objectContaining({ code: "TEXT_OVERFLOW", role: "title" }),
    ]),
  );
  expect(candidate.project.elements[1]).toMatchObject({ content: title });
  const animated = ProjectSchema.parse({
    ...candidate.project,
    timelines: [
      {
        id: "intro",
        name: "Intro",
        trigger: { type: "load" },
        tracks: [
          {
            id: "move",
            target: "scene-title",
            property: "x",
            keyframes: [
              { t: 0, v: 0 },
              { t: 43, v: 1000 },
              { t: 200, v: 0 },
            ],
          },
        ],
      },
    ],
  });
  const analysis = composeScenes(animated, { ...request, mode: "analyze" })[0]!;
  expect(analysis.findings.some((f) => f.code === "MOTION_BOUNDS")).toBe(true);
  expect(analysis.project).toEqual(animated);
});
it("rejects unknown or remote visual sources and malformed sizes", () => {
  expect(sceneBriefSchema.safeParse({ ...brief, sizes: [[Infinity, 900]] }).success).toBe(false);
  expect(
    sceneBriefSchema.safeParse({
      ...brief,
      roles: { ...brief.roles, visual: "https://example.org" },
    }).success,
  ).toBe(false);
  expect(
    planScene(empty, {
      ...request,
      brief: {
        ...brief,
        roles: { ...brief.roles, visual: { imageId: "missing", alt: "Product", aspect: 1 } },
      },
    }).ok,
  ).toBe(false);
});

it("fits mapped roles inside an existing group using local coordinates", () => {
  const frame = { x: 12, y: 10, width: 350, height: 700 };
  const project = ProjectSchema.parse({
    ...empty,
    elements: [
      { type: "group", name: "Wrapper", id: "wrap", frame },
      ...["headline", "button"].map((id) => ({
        type: "text",
        name: id,
        id,
        parentId: "wrap",
        content: "Original",
        frame,
      })),
    ],
  });
  const fit = {
    ...request,
    mode: "fit" as const,
    brief: {
      ...brief,
      template: "cta" as const,
      roles: { title: "New", action: "Try" },
      bindings: { title: "headline", action: "button" },
    },
  };
  const next = composeScenes(project, fit)[4]!;
  expect(next.resets).toEqual([]);
  expect(next.project.elements[1]).toMatchObject({
    parentId: "wrap",
    frame: { x: 8 },
    content: "New",
  });
  expect(next.bounds.title?.x).toBe(20);
  expect(
    planScene(project, {
      ...fit,
      brief: { ...fit.brief, bindings: { title: "button", action: "button" } },
    }).ok,
  ).toBe(false);
});
it("keeps an embedded asset in the project and reports an incompatible redesign", () => {
  const source = ProjectSchema.parse({
    ...empty,
    elements: [
      {
        id: "image",
        type: "image",
        name: "Photo",
        frame: { x: 0, y: 0, width: 120, height: 120 },
        src: "data:image/png;base64,AAAA",
        alt: "Product",
      },
    ],
  });
  const input = {
    ...request,
    brief: {
      ...brief,
      roles: { ...brief.roles, visual: { imageId: "image", alt: "Blue shoe", aspect: 2 } },
    },
  };
  const first = composeScenes(source, input)[0]!;
  expect(first.project.elements.at(-1)).toMatchObject({
    type: "image",
    alt: "Blue shoe",
    frame: { height: 312 },
  });
  expect(
    composeScenes(first.project, { ...request, mode: "fit" })[0]!.resets.length,
  ).toBeGreaterThan(0);
  expect(planScene(first.project, { ...request, mode: "fit" }).ok).toBe(false);
});

it("reports a layer outside the template's roles that no longer fits after a fit", () => {
  const project = composeScenes(empty, request)[0]!.project;
  const original = ProjectSchema.parse({
    ...project,
    elements: [
      ...project.elements,
      {
        id: "extra-card",
        name: "Extra card",
        type: "rect",
        frame: { x: 900, y: 600, width: 300, height: 120 },
        style: { backgroundColor: "#f3f6ff" },
      },
    ],
  });
  const mobile = composeScenes(original, { ...request, mode: "fit" })[4]!;
  expect(mobile.findings.some((f) => f.code === "OFF_SCREEN" && f.elementId === "extra-card")).toBe(
    true,
  );
  // The layer itself is untouched: fit only reports it.
  expect(mobile.project.elements.find((e) => e.id === "extra-card")!.frame.x).toBe(900);
});
