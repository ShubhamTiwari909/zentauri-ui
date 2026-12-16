import { loadProject, ProjectSchema } from "@motion-studio/core";
import { describe, expect, it } from "vitest";
import { getSample, listSamples } from "./samples";
import { REFERENCE, REFERENCE_TOPICS, projectJsonSchema, SCHEMA_SUMMARY } from "./reference";
import { validate } from "./validate";

const base = {
  schemaVersion: 11,
  project: { name: "Test", width: 400, height: 300 },
  elements: [
    { id: "dot", name: "Dot", type: "ellipse", frame: { x: 0, y: 0, width: 40, height: 40 } },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      tracks: [
        {
          id: "dot-x",
          target: "dot",
          property: "x",
          keyframes: [
            { t: 0, v: 0 },
            { t: 500, v: 100 },
          ],
        },
      ],
    },
  ],
};

describe("validate", () => {
  it("summarizes a valid project", () => {
    const result = validate(base);
    if (!result.ok) throw new Error(JSON.stringify(result.issues));
    expect(result.summary).toMatchObject({
      name: "Test",
      elements: 1,
      loadDurationMs: 500,
      timelines: [{ id: "intro", trigger: "load", tracks: 1, durationMs: 500 }],
    });
  });

  it("reports the schema's messages verbatim, with the path and the place by id", () => {
    const doc = structuredClone(base);
    doc.timelines[0]!.tracks[0]!.keyframes[1]!.t = 0;
    doc.timelines[0]!.tracks[0]!.target = "ghost";
    const result = validate(doc);
    if (result.ok) throw new Error("expected issues");

    const expected = loadProject(doc);
    if (expected.ok) throw new Error("expected issues");
    expect(result.message).toBe(expected.error.message);
    expect(result.issues.map((issue) => issue.message)).toEqual(
      expected.error.issues.map((i) => i.message),
    );

    expect(result.issues).toContainEqual(
      expect.objectContaining({
        message: "keyframe times must strictly increase",
        path: "timelines[0].tracks[0].keyframes[1].t",
        at: 'timeline "intro" › track "dot-x" › keyframes[1] › t',
      }),
    );
    expect(result.issues).toContainEqual(
      expect.objectContaining({ message: 'track targets unknown element "ghost"' }),
    );
  });

  it("lists what each option of a union said", () => {
    const doc = structuredClone(base) as Record<string, unknown> & typeof base;
    (doc.timelines[0]!.tracks[0]!.keyframes[0] as Record<string, unknown>).ease = "bouncy";
    const result = validate(doc);
    if (result.ok) throw new Error("expected issues");
    const issue = result.issues.find((i) => i.path.endsWith(".ease"))!;
    expect(issue.options?.length).toBeGreaterThan(1);
  });

  it("refuses what isn't a project, with core's message", () => {
    expect(validate([])).toMatchObject({
      ok: false,
      message: "A project file must contain a JSON object.",
    });
    expect(validate({})).toMatchObject({
      ok: false,
      message: "The file has no valid schemaVersion.",
    });
  });
});

describe("samples", () => {
  it("lists every sample and tour sample with what it uses", () => {
    const samples = listSamples();
    expect(samples.filter((s) => s.kind === "sample")).toHaveLength(7);
    expect(samples.filter((s) => s.kind === "tour")).toHaveLength(6);
    const triggers = samples.find((s) => s.id === "tour-triggers")!;
    expect(triggers.triggers).toEqual(expect.arrayContaining(["hover", "click", "view", "scroll"]));
    expect(triggers.about).toBeTruthy();
    expect(listSamples("tour").every((s) => s.kind === "tour")).toBe(true);
  });

  it("returns a sample as a valid project", () => {
    expect(ProjectSchema.safeParse(getSample("hero-entrance")).success).toBe(true);
    expect(() => getSample("nope")).toThrow(/No sample "nope"/);
  });
});

describe("reference", () => {
  it("covers every topic and every animatable property", () => {
    for (const topic of REFERENCE_TOPICS) expect(REFERENCE[topic].length).toBeGreaterThan(100);
    for (const property of ["opacity", "backgroundColor", "draw", "shape", "along", "grayscale"]) {
      expect(REFERENCE.properties).toContain(`\`${property}\``);
    }
    expect(SCHEMA_SUMMARY).not.toContain("# Making good animation");
    expect(REFERENCE.exports).toContain("`react-tailwind-motion-ts`");
  });

  it("gives the project's JSON Schema", () => {
    const schema = projectJsonSchema() as { type: string; properties: Record<string, unknown> };
    expect(schema.type).toBe("object");
    expect(Object.keys(schema.properties)).toEqual(
      expect.arrayContaining(["schemaVersion", "project", "elements", "timelines"]),
    );
  });
});
