import { describe, expect, it } from "vitest";
import {
  loadProject,
  mixPath,
  pathTemplate,
  pinProgress,
  ProjectSchema,
  sampleProject,
  SCHEMA_VERSION,
  type ProjectInput,
} from "./index";

const SQUARE = "M 10 10 L 90 10 L 90 90 L 10 90 Z";
const DIAMOND = "M 50 0 L 100 50 L 50 100 L 0 50 Z";

function input(): ProjectInput {
  return {
    schemaVersion: SCHEMA_VERSION,
    project: { name: "Pin and morph", width: 800, height: 600 },
    elements: [
      {
        id: "blob",
        name: "Blob",
        type: "path",
        d: SQUARE,
        viewBox: [0, 0, 100, 100],
        frame: { x: 100, y: 100, width: 200, height: 200 },
        style: { stroke: "#2a52be", strokeWidth: 4 },
      },
      {
        id: "card",
        name: "Card",
        type: "rect",
        frame: { x: 400, y: 100, width: 200, height: 200 },
      },
    ],
    timelines: [
      {
        id: "story",
        name: "Story",
        trigger: { type: "pin" },
        markers: [],
        tracks: [
          {
            id: "blob-shape",
            target: "blob",
            property: "shape",
            keyframes: [
              { t: 0, v: SQUARE },
              { t: 1000, v: DIAMOND },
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

const viewTimeline = (id: string): ProjectInput["timelines"][number] => ({
  id,
  name: id,
  trigger: { type: "view", target: "card" },
  markers: [],
  tracks: [],
});

describe("pinned scroll", () => {
  it("defaults to two windows of scroll, with no target", () => {
    const result = loadProject(input());
    if (!result.ok) throw result.error;
    expect(result.project.timelines[0]!.trigger).toEqual({ type: "pin", length: 2 });
  });

  it("pins once, and never beside scroll or in-view timelines", () => {
    const twice = input();
    twice.timelines.push({ ...twice.timelines[0]!, id: "again", tracks: [] });
    expect(issues(twice)).toContain("a project can pin once");

    const mixed = input();
    mixed.timelines.push(viewTimeline("reveal"));
    expect(issues(mixed)).toContain("a pinned project can't also have scroll or in-view timelines");
  });

  it("plays across its section's scroll, less one window", () => {
    // A section three windows tall scrolls two windows while its stage is pinned.
    expect(pinProgress({ top: 100, height: 2700 }, 900)).toBe(0);
    expect(pinProgress({ top: 0, height: 2700 }, 900)).toBe(0);
    expect(pinProgress({ top: -900, height: 2700 }, 900)).toBeCloseTo(0.5, 9);
    expect(pinProgress({ top: -1800, height: 2700 }, 900)).toBe(1);
    expect(pinProgress({ top: -2400, height: 2700 }, 900)).toBe(1);
  });
});

describe("morphing", () => {
  it("interpolates matching paths number by number", () => {
    expect(pathTemplate(SQUARE)).toEqual({
      template: "M # # L # # L # # L # # Z",
      numbers: [10, 10, 90, 10, 90, 90, 10, 90],
    });
    expect(mixPath(SQUARE, DIAMOND, 0.5)).toBe("M 30 5 L 95 30 L 70 95 L 5 70 Z");
    expect(mixPath(SQUARE, DIAMOND, 1 / 3)).toBe(
      "M 23.333 6.667 L 93.333 23.333 L 76.667 93.333 L 6.667 76.667 Z",
    );
  });

  it("holds the earlier path when the commands differ", () => {
    const curve = "M 0 0 C 10 10 20 20 30 30";
    expect(mixPath(SQUARE, curve, 0.5)).toBe(SQUARE);
    expect(mixPath(SQUARE, curve, 1)).toBe(curve);
  });

  it("needs keys with the same commands, on paths only, and no stagger", () => {
    const mismatched = input();
    mismatched.timelines[0]!.tracks[0]!.keyframes[1]!.v = "M 0 0 L 100 100 Z";
    expect(issues(mismatched)).toContain(
      `"shape" keys need the same path commands and point count`,
    );

    const onRect = input();
    onRect.timelines[0]!.tracks[0]!.target = "card";
    expect(issues(onRect)).toContain(`"shape" animates paths only`);
  });

  it("samples by each timeline's own time when given clocks", () => {
    const result = loadProject(input());
    if (!result.ok) throw result.error;
    const frame = sampleProject(result.project, 0, { times: { story: 500 } });
    expect(frame.get("blob")?.shape).toBe("M 30 5 L 95 30 L 70 95 L 5 70 Z");
    const rest = sampleProject(result.project, 0, { times: {} });
    expect(rest.get("blob")?.shape).toBe(SQUARE);
  });
});
