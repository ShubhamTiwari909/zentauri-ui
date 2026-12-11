import { describe, expect, it } from "vitest";
import { loadProject, ProjectSchema, SCHEMA_VERSION, type ProjectInput } from "./index";

function validProject(): ProjectInput {
  return {
    schemaVersion: SCHEMA_VERSION,
    project: { name: "Hero entrance", width: 1440, height: 900 },
    elements: [
      {
        id: "hero-title",
        name: "Hero title",
        type: "text",
        content: "Explore the world",
        frame: { x: 120, y: 320, width: 720, height: 96 },
        style: { fontSize: 64, fontWeight: 700, color: "#111111" },
      },
      {
        id: "badge",
        name: "Badge",
        type: "ellipse",
        frame: { x: 900, y: 300, width: 120, height: 120 },
      },
    ],
    timelines: [
      {
        id: "intro",
        name: "Intro",
        trigger: { type: "load" },
        tracks: [
          {
            id: "title-opacity",
            target: "hero-title",
            property: "opacity",
            keyframes: [
              { t: 0, v: 0, ease: "easeOut" },
              { t: 1000, v: 1 },
            ],
          },
          {
            id: "title-y",
            target: "hero-title",
            property: "y",
            keyframes: [
              { t: 0, v: 50, ease: [0.16, 1, 0.3, 1] },
              { t: 1000, v: 0 },
            ],
          },
          {
            id: "badge-bg",
            target: "badge",
            property: "backgroundColor",
            keyframes: [
              { t: 200, v: "#ff5a1f" },
              { t: 900, v: "#1f6bff" },
            ],
          },
        ],
      },
    ],
  };
}

function messages(input: unknown): string[] {
  const result = ProjectSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe("ProjectSchema", () => {
  it("accepts a valid v1 project and applies style defaults", () => {
    const parsed = ProjectSchema.parse(validProject());
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.elements[1]?.style).toEqual({});
  });

  it("rejects keyframes whose times do not strictly increase", () => {
    const doc = validProject();
    doc.timelines[0]!.tracks[0]!.keyframes[1]!.t = 0;
    expect(messages(doc)).toContain("keyframe times must strictly increase");
  });

  it("rejects non-integer times", () => {
    const doc = validProject();
    doc.timelines[0]!.tracks[0]!.keyframes[1]!.t = 999.5;
    expect(messages(doc).length).toBeGreaterThan(0);
  });

  it("rejects a value of the wrong kind for its property", () => {
    const doc = validProject();
    doc.timelines[0]!.tracks[2]!.keyframes[0]!.v = 4;
    expect(messages(doc)).toContain('"backgroundColor" takes a hex colour');
  });

  it("rejects opacity outside 0–1", () => {
    const doc = validProject();
    doc.timelines[0]!.tracks[0]!.keyframes[1]!.v = 1.5;
    expect(messages(doc)).toContain('"opacity" value is out of range');
  });

  it("rejects a track that targets a missing element", () => {
    const doc = validProject();
    doc.timelines[0]!.tracks[0]!.target = "ghost";
    expect(messages(doc)).toContain('track targets unknown element "ghost"');
  });

  it("rejects two tracks for the same property on one element", () => {
    const doc = validProject();
    doc.timelines[0]!.tracks[1]!.property = "opacity";
    expect(messages(doc)).toContain(
      '"opacity" on "hero-title" already has a track in this timeline',
    );
  });

  it("rejects cubic-bezier x values outside 0–1", () => {
    const doc = validProject();
    doc.timelines[0]!.tracks[1]!.keyframes[0]!.ease = [1.2, 0, 0.3, 1];
    expect(messages(doc).length).toBeGreaterThan(0);
  });

  it("rejects properties outside the v0 list", () => {
    const doc = validProject() as unknown as { timelines: { tracks: { property: string }[] }[] };
    doc.timelines[0]!.tracks[0]!.property = "width";
    expect(messages(doc).length).toBeGreaterThan(0);
  });

  it("rejects duplicate element ids", () => {
    const doc = validProject();
    doc.elements[1]!.id = "hero-title";
    expect(messages(doc)).toContain('duplicate element id "hero-title"');
  });

  it("rejects unknown keys instead of silently dropping them", () => {
    const doc = { ...validProject(), transition: { duration: 1000 } };
    expect(messages(doc).length).toBeGreaterThan(0);
  });
});

describe("loadProject", () => {
  it("loads a current-version project", () => {
    const result = loadProject(validProject());
    expect(result.ok).toBe(true);
  });

  it("refuses a project from a newer schema version with a clear message", () => {
    const result = loadProject({ ...validProject(), schemaVersion: SCHEMA_VERSION + 1 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toMatch(/newer than this editor supports/);
  });

  it("refuses input with no schemaVersion", () => {
    const { schemaVersion: _omit, ...rest } = validProject();
    const result = loadProject(rest);
    expect(result.ok).toBe(false);
  });

  it("refuses non-object input", () => {
    expect(loadProject("not json").ok).toBe(false);
    expect(loadProject(null).ok).toBe(false);
    expect(loadProject([]).ok).toBe(false);
  });

  it("returns schema issues for an invalid document", () => {
    const doc = validProject();
    doc.timelines[0]!.tracks[0]!.target = "ghost";
    const result = loadProject(doc);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.issues.length).toBeGreaterThan(0);
  });
});
