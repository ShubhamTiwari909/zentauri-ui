import { describe, expect, it } from "vitest";
import { loadProject, ProjectSchema, SCHEMA_VERSION } from "./index";

const v1 = {
  schemaVersion: 1,
  project: { name: "Old file", width: 800, height: 600 },
  elements: [
    { id: "box", name: "Box", type: "rect", frame: { x: 0, y: 0, width: 10, height: 10 } },
  ],
  timelines: [
    {
      id: "main",
      name: "Main",
      trigger: { type: "load" },
      tracks: [
        {
          id: "box-x",
          target: "box",
          property: "x",
          keyframes: [
            { t: 0, v: 0 },
            { t: 500, v: 40 },
          ],
        },
      ],
    },
  ],
};

describe("migrations from v1", () => {
  it("is at version 11", () => {
    expect(SCHEMA_VERSION).toBe(11);
  });

  it("opens a v1 file and gives each timeline an empty markers list", () => {
    const result = loadProject(v1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.project.schemaVersion).toBe(11);
    expect(result.project.timelines[0]!.markers).toEqual([]);
    expect(result.project.timelines[0]!.tracks[0]!.keyframes).toEqual(
      v1.timelines[0]!.tracks[0]!.keyframes,
    );
  });

  it("keeps markers through a load", () => {
    const doc = {
      ...v1,
      schemaVersion: 3,
      timelines: [{ ...v1.timelines[0]!, markers: [{ id: "reveal", t: 250, label: "Reveal" }] }],
    };
    const result = loadProject(doc);
    expect(result.ok && result.project.timelines[0]!.markers).toEqual([
      { id: "reveal", t: 250, label: "Reveal" },
    ]);
  });

  it("rejects duplicate marker ids, empty labels and negative times", () => {
    const base = { ...v1, schemaVersion: 2 };
    const withMarkers = (markers: unknown[]) => ({
      ...base,
      timelines: [{ ...v1.timelines[0]!, markers }],
    });
    expect(
      ProjectSchema.safeParse(
        withMarkers([
          { id: "a", t: 0, label: "A" },
          { id: "a", t: 5, label: "B" },
        ]),
      ).success,
    ).toBe(false);
    expect(ProjectSchema.safeParse(withMarkers([{ id: "a", t: 0, label: "  " }])).success).toBe(
      false,
    );
    expect(ProjectSchema.safeParse(withMarkers([{ id: "a", t: -1, label: "A" }])).success).toBe(
      false,
    );
  });

  it("still refuses a v1 file that is invalid after migrating", () => {
    const broken = {
      ...v1,
      timelines: [
        { ...v1.timelines[0]!, tracks: [{ ...v1.timelines[0]!.tracks[0]!, target: "ghost" }] },
      ],
    };
    expect(loadProject(broken).ok).toBe(false);
  });
});

it("opens all previous files as single passes and refuses future files", () => {
  for (let schemaVersion = 1; schemaVersion <= 10; schemaVersion++) {
    const result = loadProject({ ...v1, schemaVersion });
    if (!result.ok) throw result.error;
    expect(result.project.timelines[0]!.playback).toBeUndefined();
  }
  expect(loadProject({ ...v1, schemaVersion: SCHEMA_VERSION + 1 }).ok).toBe(false);
});
