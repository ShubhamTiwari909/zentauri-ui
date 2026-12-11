import { describe, expect, it } from "vitest";
import {
  flattenPath,
  loadProject,
  measure,
  pointAlong,
  ProjectSchema,
  resolveForPlayback,
  sampleProject,
  SCHEMA_VERSION,
  type ProjectInput,
} from "./index";

const along = (d: string, fraction: number) => pointAlong(measure(flattenPath(d)), fraction);

describe("path geometry", () => {
  it("measures lines, and finds the point and heading part-way", () => {
    expect(measure(flattenPath("M0 0 L100 0 V50")).total).toBe(150);
    expect(along("M0 0 L100 0 V50", 0.5)).toEqual({ point: { x: 75, y: 0 }, angle: 0 });
    expect(along("M0 0 L100 0 V50", 0.9).angle).toBe(90);
  });

  it("follows curves and arcs, flags packed without separators included", () => {
    const top = along("M0 50 A50 50 0 0 1 100 50", 0.5).point;
    expect(top.x).toBeCloseTo(50, 1);
    expect(top.y).toBeCloseTo(0, 1);
    expect(measure(flattenPath("M0 50 A50 50 0 0 1 100 50")).total).toBeCloseTo(Math.PI * 50, 0);
    // "0 01100 0": large-arc 0, sweep 1, then x 100 and y 0, relative.
    const packed = along("M0 50a50 50 0 01100 0", 0.5).point;
    expect(packed.x).toBeCloseTo(50, 1);
    expect(packed.y).toBeCloseTo(0, 1);
    const curve = along("M0 0C0 100 100 100 100 0", 0.5).point;
    expect(curve.x).toBeCloseTo(50, 1);
    expect(curve.y).toBeCloseTo(75, 1);
  });

  it("follows only the first outline", () => {
    expect(measure(flattenPath("M0 0 L10 0 M50 50 L60 50")).total).toBe(10);
  });
});

function input(): ProjectInput {
  return {
    schemaVersion: SCHEMA_VERSION,
    project: { name: "Follow", width: 800, height: 600 },
    elements: [
      {
        id: "track",
        name: "Track",
        type: "path",
        d: "M0 0 L100 0",
        viewBox: [0, 0, 100, 50],
        frame: { x: 100, y: 100, width: 200, height: 100 },
      },
      { id: "ball", name: "Ball", type: "ellipse", frame: { x: 0, y: 0, width: 20, height: 20 } },
    ],
    timelines: [
      {
        id: "intro",
        name: "Intro",
        trigger: { type: "load" },
        tracks: [
          {
            id: "ball-along",
            target: "ball",
            property: "along",
            path: { target: "track" },
            keyframes: [
              { t: 0, v: 0 },
              { t: 1000, v: 1 },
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

describe("following a path", () => {
  it("plays as X and Y that put the layer's centre on the path, as it's drawn", () => {
    const result = loadProject(input());
    if (!result.ok) throw result.error;
    const resolved = resolveForPlayback(result.project);
    const tracks = resolved.timelines[0]!.tracks;
    expect(tracks.map((track) => track.property)).toEqual(["x", "y"]);
    expect(tracks[0]!.keyframes).toHaveLength(41);
    // Halfway: (200, 100) on the artboard, less the ball's centre (10, 10).
    expect(sampleProject(resolved, 500).get("ball")).toEqual({ x: 190, y: 90 });
  });

  it("turns with the path when asked", () => {
    const doc = input();
    const track = doc.elements[0]!;
    if (track.type === "path") track.d = "M0 0 L0 50";
    doc.timelines[0]!.tracks[0]!.path = { target: "track", orient: true };
    const result = loadProject(doc);
    if (!result.ok) throw result.error;
    expect(sampleProject(resolveForPlayback(result.project), 500).get("ball")!.rotate).toBe(90);
  });

  it("follows a path that moves, turns or scales as it plays (schema v7)", () => {
    const at = (doc: ProjectInput, t: number) => {
      const result = loadProject(doc);
      if (!result.ok) throw result.error;
      return sampleProject(resolveForPlayback(result.project), t).get("ball")!;
    };
    // The path slides 100 px right over the same second: halfway it is 50 px along.
    const sliding = input();
    sliding.timelines[0]!.tracks.push({
      id: "track-x",
      target: "track",
      property: "x",
      keyframes: [
        { t: 0, v: 0 },
        { t: 1000, v: 100 },
      ],
    });
    expect(at(sliding, 500)).toEqual({ x: 240, y: 90 });

    // A path that keeps moving after the layer arrives carries it along: the samples run on.
    const longer = input();
    longer.timelines[0]!.tracks.push({
      id: "track-x",
      target: "track",
      property: "x",
      keyframes: [
        { t: 0, v: 0 },
        { t: 2000, v: 200 },
      ],
    });
    expect(at(longer, 1500)).toEqual({ x: 440, y: 90 });

    // Turned a quarter about its centre (200, 150): halfway along, (200, 100) lands at (250, 150).
    const turned = input();
    turned.elements[0]!.frame.rotation = 90;
    const quarter = at(turned, 500);
    expect(quarter.x).toBeCloseTo(240, 1);
    expect(quarter.y).toBeCloseTo(140, 1);

    // Doubled in size about its centre: the start, (100, 100), moves out to (0, 50).
    const scaled = input();
    scaled.timelines.push({
      id: "grow",
      name: "Grow",
      trigger: { type: "load" },
      tracks: [
        { id: "track-scale", target: "track", property: "scale", keyframes: [{ t: 0, v: 2 }] },
      ],
    });
    // In another load timeline: load timelines play together, so it counts too.
    expect(at(scaled, 0)).toEqual({ x: -10, y: 40 });
  });

  it("needs a path beside the layer, no stagger, and the layer's own X and Y", () => {
    const noPath = input();
    delete noPath.timelines[0]!.tracks[0]!.path;
    expect(issues(noPath)).toContain(`"along" names the path layer to follow`);

    const notPath = input();
    notPath.timelines[0]!.tracks[0]!.path = { target: "ball" };
    expect(issues(notPath)).toContain(`"ball" isn't a path layer this one can follow`);

    const clash = input();
    clash.timelines[0]!.tracks.push({
      id: "ball-x",
      target: "ball",
      property: "x",
      keyframes: [{ t: 0, v: 0 }],
    });
    expect(issues(clash)).toContain(`"x" on "ball" already has a track in this timeline`);

    const stray = input();
    stray.timelines[0]!.tracks.push({
      id: "ball-y",
      target: "ball",
      property: "opacity",
      path: { target: "track" },
      keyframes: [{ t: 0, v: 1 }],
    });
    expect(issues(stray)).toContain(`only an "along" track follows a path`);
  });
});
