import { describe, expect, it } from "vitest";
import {
  isInView,
  loadProject,
  pathAttributes,
  ProjectSchema,
  SCHEMA_VERSION,
  scrollProgress,
  staticCss,
  type ProjectInput,
} from "./index";

function input(): ProjectInput {
  return {
    schemaVersion: SCHEMA_VERSION,
    project: { name: "Scroll", width: 800, height: 600 },
    elements: [
      {
        id: "line",
        name: "Line",
        type: "path",
        d: "M0 50 C 50 0, 150 100, 200 50",
        viewBox: [0, 0, 200, 100],
        frame: { x: 100, y: 100, width: 400, height: 200 },
        style: { stroke: "#2a52be", strokeWidth: 6 },
      },
      {
        id: "card",
        name: "Card",
        type: "rect",
        frame: { x: 100, y: 350, width: 300, height: 200 },
      },
    ],
    timelines: [
      {
        id: "draw",
        name: "Draw",
        trigger: { type: "scroll", target: "line" },
        markers: [],
        tracks: [
          {
            id: "line-draw",
            target: "line",
            property: "draw",
            keyframes: [
              { t: 0, v: 0 },
              { t: 1000, v: 1 },
            ],
          },
        ],
      },
      {
        id: "reveal",
        name: "Reveal",
        trigger: { type: "view", target: "card" },
        markers: [],
        tracks: [
          {
            id: "card-opacity",
            target: "card",
            property: "opacity",
            keyframes: [
              { t: 0, v: 0 },
              { t: 400, v: 1 },
            ],
          },
        ],
      },
    ],
  };
}

const issues = (doc: ProjectInput) => {
  const result = ProjectSchema.safeParse(doc);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe("paths (schema v5)", () => {
  it("load with their stroke, and default their scroll and view triggers", () => {
    const result = loadProject(input());
    if (!result.ok) throw result.error;
    expect(result.project.timelines[0]!.trigger).toEqual({
      type: "scroll",
      target: "line",
      start: [0, 1],
      end: [1, 0],
    });
    expect(result.project.timelines[1]!.trigger).toEqual({
      type: "view",
      target: "card",
      inset: 0.2,
      once: false,
    });
  });

  it("are the only layers draw can animate", () => {
    const doc = input();
    doc.timelines[1]!.tracks[0]!.property = "draw";
    expect(issues(doc)).toContain(`"draw" animates paths only`);
  });

  it("draw with a stroke that keeps its width, revealed through --ms-draw", () => {
    const result = loadProject(input());
    if (!result.ok) throw result.error;
    const line = result.project.elements[0]!;
    if (line.type !== "path") throw new Error("fixture changed");
    expect(Object.fromEntries(pathAttributes(line))).toMatchObject({
      stroke: "#2a52be",
      "stroke-width": "6",
      fill: "none",
      "vector-effect": "non-scaling-stroke",
      pathLength: "1",
    });
    // The box itself carries no fill or border.
    expect(staticCss(line).map(([property]) => property)).not.toContain("background-color");
  });
});

describe("scroll progress", () => {
  const points = { start: [0, 1] as const, end: [1, 0] as const };

  it("is 0 until the target's top reaches the window's bottom, 1 once its bottom leaves the top", () => {
    expect(scrollProgress(points, { top: 1200, height: 200 }, 900)).toBe(0);
    expect(scrollProgress(points, { top: 900, height: 200 }, 900)).toBe(0);
    expect(scrollProgress(points, { top: -200, height: 200 }, 900)).toBe(1);
    // Halfway through the 1100 px of travel.
    expect(scrollProgress(points, { top: 350, height: 200 }, 900)).toBeCloseTo(0.5, 9);
  });

  it("follows other start and end lines", () => {
    const middle = { start: [0, 0.5] as const, end: [0.5, 0.5] as const };
    expect(scrollProgress(middle, { top: 450, height: 400 }, 900)).toBe(0);
    expect(scrollProgress(middle, { top: 350, height: 400 }, 900)).toBeCloseTo(0.5, 9);
    expect(scrollProgress(middle, { top: 250, height: 400 }, 900)).toBe(1);
  });
});

describe("in view", () => {
  it("counts any part of the target inside the inset window", () => {
    expect(isInView(0.2, { top: 730, height: 100 }, 900)).toBe(false);
    expect(isInView(0.2, { top: 700, height: 100 }, 900)).toBe(true);
    expect(isInView(0.2, { top: 90, height: 100 }, 900)).toBe(true);
    expect(isInView(0.2, { top: 70, height: 100 }, 900)).toBe(false);
  });
});
