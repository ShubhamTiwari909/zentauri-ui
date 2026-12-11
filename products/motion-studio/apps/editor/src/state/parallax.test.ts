import { loadProject, ProjectSchema, type Project, type ProjectInput } from "@motion-studio/core";
import { heroEntrance, shapeShift } from "@motion-studio/fixtures";
import { produce } from "immer";
import { describe, expect, it } from "vitest";
import {
  PARALLAX_ID,
  parallaxAxis,
  parallaxBlocked,
  parallaxDepth,
  setParallax,
  type ParallaxAxis,
} from "./parallax";

function load(input: ProjectInput): Project {
  const result = loadProject(input);
  if (!result.ok) throw result.error;
  return result.project;
}

function valid(project: Project) {
  const parsed = ProjectSchema.safeParse(project);
  if (!parsed.success) throw new Error(JSON.stringify(parsed.error.issues, null, 2));
  return project;
}

function apply(project: Project, id: string, depth: number, axis: ParallaxAxis = "y") {
  const result = setParallax(project, id, depth, axis);
  if ("error" in result) throw new Error(result.error);
  return valid(produce(project, result.recipe));
}

describe("parallax", () => {
  it("gives a layer a linear Y track in a scroll timeline measured against the backdrop", () => {
    const next = apply(load(heroEntrance), "orb", 40);
    const timeline = next.timelines.find((t) => t.id === PARALLAX_ID)!;
    expect(timeline.trigger).toEqual({
      type: "scroll",
      target: "backdrop",
      start: [0, 1],
      end: [1, 0],
    });
    // A quarter of the 900 px artboard at full depth: 40% of 225 px each way.
    expect(timeline.tracks).toEqual([
      {
        id: "orb-parallax",
        target: "orb",
        property: "y",
        keyframes: [
          { t: 0, v: -90 },
          { t: 1000, v: 90 },
        ],
      },
    ]);
    expect(parallaxDepth(next, "orb")).toBe(40);
  });

  it("changes a depth in place, and depth 0 removes the track and then the timeline", () => {
    const deeper = apply(apply(load(heroEntrance), "orb", 40), "orb", -60);
    expect(parallaxDepth(deeper, "orb")).toBe(-60);
    expect(deeper.timelines.find((t) => t.id === PARALLAX_ID)!.tracks).toHaveLength(1);
    const flat = apply(deeper, "orb", 0);
    expect(flat.timelines.some((t) => t.id === PARALLAX_ID)).toBe(false);
  });

  it("says why a layer can't take a depth", () => {
    const project = load(heroEntrance);
    expect(parallaxBlocked(project, "backdrop")).toMatch(/measures the scroll/);
    expect(parallaxBlocked(project, "headline")).toMatch(/Y already plays in Intro/);
    expect(parallaxBlocked(load(shapeShift), "blob")).toMatch(/pinned project/);
    expect(setParallax(project, "headline", 30)).toEqual({
      error: expect.stringMatching(/Y already plays/),
    });
  });

  it("drifts sideways on X, as a share of the artboard's width, for a layer whose Y animates", () => {
    const project = load(heroEntrance);
    expect(parallaxBlocked(project, "headline", "x")).toBeNull();
    const next = apply(project, "headline", 50, "x");
    // A quarter of the 1440 px artboard at full depth: half of 360 px each way.
    expect(next.timelines.find((t) => t.id === PARALLAX_ID)!.tracks).toEqual([
      {
        id: "headline-parallax",
        target: "headline",
        property: "x",
        keyframes: [
          { t: 0, v: -180 },
          { t: 1000, v: 180 },
        ],
      },
    ]);
    expect(parallaxAxis(next, "headline")).toBe("x");
    expect(parallaxDepth(next, "headline")).toBe(50);
  });

  it("moves a depth to the other axis, keeping one track per layer", () => {
    const sideways = apply(apply(load(heroEntrance), "orb", 40), "orb", 40, "x");
    const tracks = sideways.timelines.find((t) => t.id === PARALLAX_ID)!.tracks;
    expect(tracks.map((track) => track.property)).toEqual(["x"]);
    expect(parallaxDepth(sideways, "orb")).toBe(40);
  });
});
