import { describe, expect, it } from "vitest";
import {
  expandStagger,
  loadProject,
  playbackDuration,
  projectDuration,
  ProjectSchema,
  resolveEase,
  resolveForPlayback,
  sampleProject,
  SCHEMA_VERSION,
  springOvershoot,
  springPosition,
  springSettleTime,
  staggerDelays,
  type Project,
  type ProjectInput,
} from "./index";

/** A card that springs up on hover, a row of dots that fade in staggered, a button to click. */
function input(): ProjectInput {
  return {
    schemaVersion: SCHEMA_VERSION,
    project: { name: "Interactions", width: 800, height: 600 },
    elements: [
      {
        id: "card",
        name: "Card",
        type: "rect",
        frame: { x: 100, y: 100, width: 300, height: 200 },
      },
      {
        id: "dots",
        name: "Dots",
        type: "group",
        frame: { x: 100, y: 400, width: 300, height: 40 },
      },
      {
        id: "dot-a",
        name: "A",
        type: "ellipse",
        parentId: "dots",
        frame: { x: 0, y: 0, width: 40, height: 40 },
      },
      {
        id: "dot-b",
        name: "B",
        type: "ellipse",
        parentId: "dots",
        frame: { x: 60, y: 0, width: 40, height: 40 },
      },
      {
        id: "dot-c",
        name: "C",
        type: "ellipse",
        parentId: "dots",
        frame: { x: 120, y: 0, width: 40, height: 40 },
      },
      {
        id: "button",
        name: "Button",
        type: "rect",
        frame: { x: 500, y: 100, width: 120, height: 48 },
      },
    ],
    timelines: [
      {
        id: "intro",
        name: "Intro",
        trigger: { type: "load" },
        markers: [],
        tracks: [
          {
            id: "dots-opacity",
            target: "dots",
            property: "opacity",
            stagger: { each: 100, from: "first" },
            keyframes: [
              { t: 0, v: 0 },
              { t: 300, v: 1 },
            ],
          },
        ],
      },
      {
        id: "lift",
        name: "Lift",
        trigger: { type: "hover", target: "card" },
        markers: [],
        tracks: [
          {
            id: "card-y",
            target: "card",
            property: "y",
            keyframes: [
              { t: 0, v: 0, ease: { type: "spring", stiffness: 300, damping: 20, mass: 1 } },
              { t: 600, v: -12 },
            ],
          },
        ],
      },
      {
        id: "press",
        name: "Press",
        trigger: { type: "click", target: "button", action: "toggle" },
        markers: [],
        tracks: [
          {
            id: "button-scale",
            target: "button",
            property: "scale",
            keyframes: [
              { t: 0, v: 1 },
              { t: 200, v: 0.9 },
            ],
          },
        ],
      },
    ],
  };
}

function load(doc: ProjectInput = input()): Project {
  const result = loadProject(doc);
  if (!result.ok) throw result.error;
  return result.project;
}

const issues = (doc: ProjectInput) => {
  const result = ProjectSchema.safeParse(doc);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe("springs", () => {
  const params = { stiffness: 170, damping: 26, mass: 1 };

  it("start at rest at 0 and settle on 1", () => {
    expect(springPosition(params, 0)).toBe(0);
    expect(springPosition(params, 5)).toBeCloseTo(1, 6);
  });

  it("bounce when underdamped and don't when overdamped or critically damped", () => {
    expect(springOvershoot({ stiffness: 300, damping: 10, mass: 1 })).toBeGreaterThan(0.2);
    expect(springOvershoot({ stiffness: 100, damping: 40, mass: 1 })).toBe(0);
    // ζ = 1: damping = 2√(k·m) = 20.
    expect(springOvershoot({ stiffness: 100, damping: 20, mass: 1 })).toBe(0);
    expect(springPosition({ stiffness: 100, damping: 20, mass: 1 }, 0.5)).toBeCloseTo(
      1 - Math.exp(-5) * 6,
      9,
    );
  });

  it("report when they settle", () => {
    const settle = springSettleTime(params);
    expect(settle).toBeGreaterThan(300);
    expect(settle).toBeLessThan(1200);
    expect(Math.abs(springPosition(params, settle / 1000) - 1)).toBeLessThanOrEqual(0.001);
  });

  it("run in real time, so a longer segment doesn't stretch the curve", () => {
    const ease = { type: "spring" as const, ...params };
    expect(resolveEase(ease, 1000)(0.25)).toBeCloseTo(springPosition(params, 0.25), 12);
    expect(resolveEase(ease, 2000)(0.125)).toBeCloseTo(springPosition(params, 0.25), 12);
    // The segment's end lands exactly on its end key.
    expect(resolveEase(ease, 100)(1)).toBe(1);
  });

  it("shape a track's segment", () => {
    const project = load();
    const at = (t: number) =>
      sampleProject(project, t, { active: "lift" }).get("card")!.y as number;
    expect(at(0)).toBe(0);
    expect(at(150)).toBeCloseTo(
      -12 * springPosition({ stiffness: 300, damping: 20, mass: 1 }, 0.15),
      9,
    );
    expect(at(600)).toBe(-12);
  });

  it("are validated", () => {
    const doc = input();
    doc.timelines[1]!.tracks[0]!.keyframes[0]!.ease = {
      type: "spring",
      stiffness: 0,
      damping: 20,
      mass: 1,
    };
    expect(issues(doc).length).toBeGreaterThan(0);
  });
});

describe("stagger", () => {
  it("delays each child by its distance from the origin", () => {
    expect(staggerDelays({ each: 100, from: "first" }, 4)).toEqual([0, 100, 200, 300]);
    expect(staggerDelays({ each: 100, from: "last" }, 4)).toEqual([300, 200, 100, 0]);
    expect(staggerDelays({ each: 100, from: "center" }, 4)).toEqual([150, 50, 50, 150]);
    expect(staggerDelays({ each: 100, from: "center" }, 5)).toEqual([200, 100, 0, 100, 200]);
  });

  it("animates the group's children, not the group", () => {
    const project = load();
    const frame = sampleProject(project, 150);
    expect(frame.get("dots")).toBeUndefined();
    expect(frame.get("dot-a")!.opacity).toBeCloseTo(0.5, 9);
    expect(frame.get("dot-b")!.opacity).toBeCloseTo(50 / 300, 9);
    expect(frame.get("dot-c")!.opacity).toBe(0);
    expect(expandStagger(project).timelines[0]!.tracks.map((track) => track.id)).toEqual([
      "dots-opacity--dot-a",
      "dots-opacity--dot-b",
      "dots-opacity--dot-c",
    ]);
  });

  it("counts the last child's delay in the duration", () => {
    expect(projectDuration(load())).toBe(500);
  });

  it("needs a group with children", () => {
    const doc = input();
    doc.timelines[0]!.tracks[0]!.target = "card";
    expect(issues(doc)).toContain(
      `stagger needs a group with layers in it, or a text; "card" isn't one`,
    );
  });
});

describe("triggers", () => {
  it("rest interaction timelines at their start while the load timelines play", () => {
    const frame = sampleProject(load(), 0);
    expect(frame.get("card")!.y).toBe(0);
    expect(frame.get("button")!.scale).toBe(1);
  });

  it("play the active interaction with the load timelines finished", () => {
    const project = load();
    const frame = sampleProject(project, 200, { active: "press" });
    expect(frame.get("button")!.scale).toBe(0.9);
    expect(frame.get("dot-c")!.opacity).toBe(1);
    expect(frame.get("card")!.y).toBe(0);
    expect(playbackDuration(project, "press")).toBe(200);
    expect(playbackDuration(project, "intro")).toBe(500);
    expect(playbackDuration(project)).toBe(500);
  });

  it("need a target that exists", () => {
    const doc = input();
    doc.timelines[1]!.trigger = { type: "hover", target: "ghost" };
    expect(issues(doc)).toContain(`trigger targets unknown element "ghost"`);
  });

  it("can't animate a property another timeline animates", () => {
    const doc = input();
    doc.timelines[2]!.tracks.push({
      id: "dot-b-opacity",
      target: "dot-b",
      property: "opacity",
      keyframes: [{ t: 0, v: 1 }],
    });
    expect(issues(doc)).toContain(`"opacity" on "dot-b" is already animated by timeline "intro"`);
  });

  it("default a click to toggling", () => {
    const doc = input();
    doc.timelines[2]!.trigger = { type: "click", target: "button" } as never;
    const project = load(doc);
    expect(project.timelines[2]!.trigger).toEqual({
      type: "click",
      target: "button",
      action: "toggle",
    });
  });
});

describe("static rotation with stagger and triggers", () => {
  it("folds shared child rotation into a staggered rotate track", () => {
    const doc = input();
    for (const element of doc.elements) {
      if (element.parentId === "dots") element.frame.rotation = 10;
    }
    doc.timelines[0]!.tracks.push({
      id: "dots-rotate",
      target: "dots",
      property: "rotate",
      stagger: { each: 50, from: "last" },
      keyframes: [
        { t: 0, v: -10 },
        { t: 200, v: 0 },
      ],
    });
    const track = resolveForPlayback(load(doc)).timelines[0]!.tracks.find(
      (t) => t.id === "dots-rotate",
    )!;
    expect(track.stagger).toEqual({ each: 50, from: "last" });
    expect(track.keyframes.map((key) => key.v)).toEqual([0, 10]);
  });

  it("splits a staggered rotate track when children are tilted differently", () => {
    const doc = input();
    doc.elements.find((element) => element.id === "dot-b")!.frame.rotation = 30;
    doc.timelines[0]!.tracks.push({
      id: "dots-rotate",
      target: "dots",
      property: "rotate",
      stagger: { each: 50, from: "first" },
      keyframes: [
        { t: 0, v: 0 },
        { t: 200, v: 90 },
      ],
    });
    const tracks = resolveForPlayback(load(doc)).timelines[0]!.tracks.filter((t) =>
      t.id.startsWith("dots-rotate"),
    );
    expect(tracks.map((t) => [t.target, t.keyframes[0]!.t, t.keyframes[0]!.v])).toEqual([
      ["dot-a", 0, 0],
      ["dot-b", 50, 30],
      ["dot-c", 100, 0],
    ]);
  });

  it("holds an unanimated rotation in a load timeline, not an interaction", () => {
    const doc = input();
    doc.timelines = [doc.timelines[1]!];
    doc.elements[0]!.frame.rotation = 5;
    doc.elements.find((element) => element.id === "button")!.frame.rotation = -3;
    const resolved = resolveForPlayback(load(doc));
    expect(resolved.timelines.map((t) => [t.id, t.trigger.type])).toEqual([
      ["lift", "hover"],
      ["main", "load"],
    ]);
    expect(resolved.timelines[1]!.tracks.map((t) => t.target)).toEqual(["card", "button"]);
  });
});
