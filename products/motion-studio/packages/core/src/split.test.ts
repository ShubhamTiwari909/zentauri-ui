import { describe, expect, it } from "vitest";
import {
  expandStagger,
  loadProject,
  ProjectSchema,
  sampleProject,
  SCHEMA_VERSION,
  splitText,
  staggerChildren,
  type ProjectInput,
} from "./index";

function input(by: "letter" | "word" | "line" = "letter"): ProjectInput {
  return {
    schemaVersion: SCHEMA_VERSION,
    project: { name: "Split", width: 800, height: 400 },
    elements: [
      {
        id: "title",
        name: "Title",
        type: "text",
        content: "Hi there,\nyou",
        frame: { x: 40, y: 40, width: 600, height: 200 },
      },
      { id: "box", name: "Box", type: "rect", frame: { x: 0, y: 0, width: 10, height: 10 } },
    ],
    timelines: [
      {
        id: "intro",
        name: "Intro",
        trigger: { type: "load" },
        tracks: [
          {
            id: "title-y",
            target: "title",
            property: "y",
            stagger: { each: 50, from: "first", by },
            keyframes: [
              { t: 0, v: 20 },
              { t: 400, v: 0 },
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

describe("split text", () => {
  it("splits into words and the exact whitespace between them", () => {
    expect(splitText("Hi there,\nyou", "word")).toEqual([
      { kind: "word", text: "Hi", pieces: [{ text: "Hi", index: 0 }] },
      { kind: "space", text: " " },
      { kind: "word", text: "there,", pieces: [{ text: "there,", index: 1 }] },
      { kind: "space", text: "\n" },
      { kind: "word", text: "you", pieces: [{ text: "you", index: 2 }] },
    ]);
  });

  it("splits into letters, counting only letters, and keeps emoji whole", () => {
    const runs = splitText("ab 👋🏽c", "letter");
    expect(runs.flatMap((run) => (run.kind === "word" ? run.pieces : []))).toEqual([
      { text: "a", index: 0 },
      { text: "b", index: 1 },
      { text: "👋🏽", index: 2 },
      { text: "c", index: 3 },
    ]);
  });

  it("splits into lines at the text's own line breaks, spaces kept inside them (schema v7)", () => {
    expect(splitText("Hi there,\nyou\r\n\nall", "line")).toEqual([
      { kind: "word", text: "Hi there,", pieces: [{ text: "Hi there,", index: 0 }] },
      { kind: "space", text: "\n" },
      { kind: "word", text: "you", pieces: [{ text: "you", index: 1 }] },
      { kind: "space", text: "\r\n\n" },
      { kind: "word", text: "all", pieces: [{ text: "all", index: 2 }] },
    ]);
    const result = loadProject(input("line"));
    if (!result.ok) throw result.error;
    expect(staggerChildren(result.project, "title")).toEqual(["title__0", "title__1"]);
    expect(sampleProject(result.project, 0).get("title__1")).toEqual({ y: 20 });
  });

  it("staggers a track across the pieces, each delayed in turn", () => {
    const result = loadProject(input());
    if (!result.ok) throw result.error;
    expect(staggerChildren(result.project, "title")).toHaveLength(11);
    const tracks = expandStagger(result.project).timelines[0]!.tracks;
    expect(tracks.map((track) => track.target).slice(0, 3)).toEqual([
      "title__0",
      "title__1",
      "title__2",
    ]);
    // The third letter starts 100 ms in, so at 100 ms it hasn't moved yet.
    expect(sampleProject(result.project, 100).get("title__2")!.y).toBe(20);
    expect(sampleProject(result.project, 1000).get("title__10")!.y).toBe(0);
  });

  it("needs a way to split, animates only what inline pieces can, and splits one way", () => {
    const noBy = input();
    delete noBy.timelines[0]!.tracks[0]!.stagger!.by;
    expect(issues(noBy)).toContain(
      `stagger on text "title" splits it by "letter", "word" or "line"`,
    );

    const fill = input();
    fill.timelines[0]!.tracks[0]!.property = "backgroundColor";
    fill.timelines[0]!.tracks[0]!.keyframes = [{ t: 0, v: "#000000" }];
    expect(issues(fill)).toContain(`split text can't animate "backgroundColor"`);

    const twoWays = input("word");
    twoWays.timelines[0]!.tracks.push({
      id: "title-opacity",
      target: "title",
      property: "opacity",
      stagger: { each: 30, from: "first", by: "letter" },
      keyframes: [{ t: 0, v: 0 }],
    });
    expect(issues(twoWays)).toContain(
      `"title" is split by word in another track; split it one way`,
    );

    const onRect = input();
    onRect.elements.push({
      id: "group",
      name: "Group",
      type: "group",
      frame: { x: 0, y: 0, width: 1, height: 1 },
    });
    onRect.elements[1]!.parentId = "group";
    onRect.timelines[0]!.tracks[0]!.target = "group";
    expect(issues(onRect)).toContain("only text splits by letter or word");
  });
});
