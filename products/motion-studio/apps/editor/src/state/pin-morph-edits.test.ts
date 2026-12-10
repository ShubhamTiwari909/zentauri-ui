import { loadProject, ProjectSchema, type Project, type ProjectInput } from "@motion-studio/core";
import { heroEntrance, shapeShift } from "@motion-studio/fixtures";
import { produce } from "immer";
import { describe, expect, it } from "vitest";
import { timelineLabel } from "../lib/project";
import { addInteraction, morphTo } from "./edits";

function load(input: ProjectInput): Project {
  const result = loadProject(input);
  if (!result.ok) throw result.error;
  return result.project;
}

/** Every edit must leave a project the schema accepts. */
function valid(project: Project) {
  const parsed = ProjectSchema.safeParse(project);
  if (!parsed.success) throw new Error(JSON.stringify(parsed.error.issues, null, 2));
  return project;
}

const TRIANGLE = "M 50 0 L 100 100 L 0 100 Z";
/** Stands in for lib/morph, which needs a browser to measure paths: same template, new numbers. */
const fakeMorph = (existing: string[]) => ({
  existing: existing.map(() => TRIANGLE),
  target: TRIANGLE.replace("50 0", "50 10"),
});

describe("pinned scroll in the editor", () => {
  it("adds one pinned timeline with no layer, two windows long", () => {
    const project = load(heroEntrance);
    const added = addInteraction(project, "pin", "");
    if (!added) throw new Error("not added");
    const next = valid(produce(project, added.recipe));
    const pinned = next.timelines.find((timeline) => timeline.id === added.id)!;
    expect(pinned.trigger).toEqual({ type: "pin", length: 2 });
    expect(timelineLabel(next, pinned)).toBe("Pinned scroll · 2×");
  });
});

describe("morphing in the editor", () => {
  it("starts a shape track at the playhead that morphs over 800 ms", () => {
    const project = produce(load(shapeShift), (draft) => {
      const story = draft.timelines.find((timeline) => timeline.id === "story")!;
      story.tracks = story.tracks.filter((track) => track.id !== "wave-shape");
    });
    const result = morphTo(project, "wave", "story", 250, fakeMorph);
    if ("error" in result) throw new Error(result.error);
    const next = valid(produce(project, result.recipe));
    const track = next.timelines
      .find((timeline) => timeline.id === "story")!
      .tracks.find((candidate) => candidate.id === result.trackId)!;
    expect(track.property).toBe("shape");
    expect(track.keyframes.map((key) => [key.t, key.v])).toEqual([
      [250, TRIANGLE],
      [1050, "M 50 10 L 100 100 L 0 100 Z"],
    ]);
    expect(result.t).toBe(1050);
  });

  it("resamples every key of an existing track and adds the new one", () => {
    const project = load(shapeShift);
    const result = morphTo(project, "blob", "intro", 600, fakeMorph);
    if ("error" in result) throw new Error(result.error);
    const next = valid(produce(project, result.recipe));
    const track = next.timelines[0]!.tracks.find((candidate) => candidate.id === "blob-shape")!;
    expect(track.keyframes.map((key) => key.t)).toEqual([200, 600, 1200]);
    expect(track.keyframes[1]!.v).toBe("M 50 10 L 100 100 L 0 100 Z");
    expect(track.keyframes[0]!.v).toBe(TRIANGLE);
  });

  it("keeps a layer's shape in one timeline", () => {
    const project = load(shapeShift);
    expect(morphTo(project, "blob", "story", 0, fakeMorph)).toEqual({
      error: "Blob's shape plays in Intro. Switch to it to add a shape.",
    });
    expect(morphTo(project, "backdrop", "intro", 0, fakeMorph)).toEqual({
      error: "Only a path can morph.",
    });
  });
});
