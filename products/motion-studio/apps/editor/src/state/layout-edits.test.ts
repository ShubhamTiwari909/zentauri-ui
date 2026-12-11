import { loadProject, ProjectSchema, type Project } from "@motion-studio/core";
import { heroEntrance, scrollStory } from "@motion-studio/fixtures";
import { produce } from "immer";
import { describe, expect, it } from "vitest";
import { deleteElements, duplicateElement } from "./edits";
import {
  align,
  distribute,
  groupElements,
  moveElements,
  moveIntoGroup,
  moveToIndex,
  reorder,
  setFrame,
  ungroup,
} from "./layout-edits";

function sample(): Project {
  const result = loadProject(heroEntrance);
  if (!result.ok) throw result.error;
  return result.project;
}

function valid(project: Project) {
  const parsed = ProjectSchema.safeParse(project);
  if (!parsed.success) throw new Error(JSON.stringify(parsed.error.issues, null, 2));
  return project;
}

const ids = (project: Project, parentId?: string) =>
  project.elements.filter((e) => e.parentId === parentId).map((e) => e.id);
const get = (project: Project, id: string) => project.elements.find((e) => e.id === id)!;

describe("moving and framing", () => {
  it("moves several elements by a delta, rounding to whole pixels", () => {
    const next = valid(
      produce(
        sample(),
        moveElements([
          { id: "orb", dx: 10.4, dy: -5.6 },
          { id: "cta", dx: 10.4, dy: -5.6 },
        ]),
      ),
    );
    expect(get(next, "orb").frame).toMatchObject({ x: 1020, y: 194 });
    expect(get(next, "cta").frame).toMatchObject({ x: 130, y: 462 });
  });

  it("sets a frame, keeps a minimum size, and normalises rotation to −180–180", () => {
    let next = valid(produce(sample(), setFrame("orb", { width: -20, rotation: 370 })));
    expect(get(next, "orb").frame).toMatchObject({ width: 1, rotation: 10 });
    next = valid(produce(next, setFrame("orb", { rotation: 360 })));
    expect(get(next, "orb").frame.rotation).toBeUndefined();
  });
});

describe("stacking order", () => {
  it("brings forward, sends backward, to front and to back among siblings", () => {
    let next = produce(sample(), reorder(["orb"], "forward"));
    expect(ids(next)).toEqual(["backdrop", "eyebrow", "orb", "headline", "cta"]);
    next = produce(next, reorder(["orb"], "front"));
    expect(ids(next)).toEqual(["backdrop", "eyebrow", "headline", "cta", "orb"]);
    next = produce(next, reorder(["orb", "cta"], "back"));
    expect(ids(next)).toEqual(["cta", "orb", "backdrop", "eyebrow", "headline"]);
    next = produce(next, reorder(["headline"], "forward"));
    expect(ids(next)).toEqual(["cta", "orb", "backdrop", "eyebrow", "headline"]);
  });

  it("places a layer at an index among its siblings", () => {
    const next = valid(produce(sample(), moveToIndex("cta", 0)));
    expect(ids(next)).toEqual(["cta", "backdrop", "orb", "eyebrow", "headline"]);
  });
});

describe("moving layers between groups", () => {
  /** Hero entrance with Headline and CTA grouped: the group sits at (120, 296). */
  const grouped = () => {
    const project = sample();
    const result = groupElements(project, ["headline", "cta"]);
    if ("error" in result) throw new Error(result.error);
    return { project: produce(project, result.recipe), group: result.id };
  };

  it("moves a layer into a group at the same place on the artboard, on top of its siblings", () => {
    const { project, group } = grouped();
    const orb = get(project, "orb").frame;
    const result = moveIntoGroup(project, ["orb"], group);
    if ("error" in result) throw new Error(result.error);
    const next = valid(produce(project, result.recipe));
    expect(get(next, "orb").parentId).toBe(group);
    expect(get(next, "orb").frame).toMatchObject({ x: orb.x - 120, y: orb.y - 296 });
    expect(ids(next, group)).toEqual(["headline", "cta", "orb"]);
    // Tracks are offsets from the frame, so they don't change.
    expect(next.timelines).toEqual(project.timelines);
  });

  it("moves a layer out of its group to the artboard, keeping its place", () => {
    const { project, group } = grouped();
    const result = moveIntoGroup(project, ["cta"], undefined);
    if ("error" in result) throw new Error(result.error);
    const next = valid(produce(project, result.recipe));
    expect(get(next, "cta").parentId).toBeUndefined();
    expect(get(next, "cta").frame).toMatchObject(
      Object.fromEntries(
        Object.entries(get(sample(), "cta").frame).filter(([k]) => "xy".includes(k)),
      ),
    );
    expect(ids(next, group)).toEqual(["headline"]);
  });

  it("refuses a group into itself, a layer already there, or a non-group", () => {
    const { project, group } = grouped();
    expect(moveIntoGroup(project, [group], group)).toHaveProperty("error");
    expect(moveIntoGroup(project, ["headline"], group)).toHaveProperty("error");
    expect(moveIntoGroup(project, ["orb"], "cta")).toHaveProperty("error");
  });

  it("refuses, with the schema's reason, a move the project can't take", () => {
    const loaded = loadProject(scrollStory);
    if (!loaded.ok) throw loaded.error;
    // The chart dot follows the chart line, so the line can't leave it for another group.
    const boxed = groupElements(loaded.project, ["panel", "badge"]);
    if ("error" in boxed) throw new Error(boxed.error);
    const apart = moveIntoGroup(produce(loaded.project, boxed.recipe), ["chart"], boxed.id);
    expect((apart as { error: string }).error).toMatch(/follows a path beside it/);
    // Its own draw track and the icons group's staggered draw would both animate it.
    const twice = moveIntoGroup(loaded.project, ["chart"], "icons");
    expect((twice as { error: string }).error).toMatch(/already animated/);
    // The icons group draws each of its layers in turn, and a dot has no stroke to draw.
    const draw = moveIntoGroup(loaded.project, ["chart-dot"], "icons");
    expect((draw as { error: string }).error).toMatch(/"draw" animates paths only/);
  });
});

describe("groups", () => {
  it("groups siblings into their bounds and makes their frames relative", () => {
    const project = sample();
    const result = groupElements(project, ["headline", "cta"]);
    if ("error" in result) throw new Error(result.error);
    const next = valid(produce(project, result.recipe));
    expect(get(next, result.id).frame).toEqual({ x: 120, y: 296, width: 860, height: 236 });
    expect(get(next, "headline").frame).toMatchObject({ x: 0, y: 0 });
    expect(get(next, "cta").frame).toMatchObject({ x: 0, y: 172 });
    expect(ids(next)).toEqual(["backdrop", "orb", "eyebrow", result.id]);
    expect(ids(next, result.id)).toEqual(["headline", "cta"]);
    // Tracks are offsets from each frame, so they don't change.
    expect(next.timelines).toEqual(project.timelines);
  });

  it("refuses to group a single layer or layers from different groups", () => {
    expect(groupElements(sample(), ["orb"])).toHaveProperty("error");
    const project = sample();
    const result = groupElements(project, ["headline", "cta"]) as {
      id: string;
      recipe: (d: Project) => void;
    };
    const grouped = produce(project, result.recipe);
    expect(groupElements(grouped, ["headline", "orb"])).toHaveProperty("error");
  });

  it("ungroups back to the same artboard positions", () => {
    const project = sample();
    const result = groupElements(project, ["headline", "cta"]) as {
      id: string;
      recipe: (d: Project) => void;
    };
    const next = valid(produce(produce(project, result.recipe), ungroup(result.id)));
    expect(get(next, "headline").frame).toEqual(get(project, "headline").frame);
    expect(get(next, "cta").parentId).toBeUndefined();
    expect(next.elements.some((e) => e.id === result.id)).toBe(false);
  });

  it("duplicates and deletes a whole group with what's inside it", () => {
    const project = sample();
    const result = groupElements(project, ["headline", "cta"]) as {
      id: string;
      recipe: (d: Project) => void;
    };
    const grouped = produce(project, result.recipe);
    const copy = duplicateElement(grouped, result.id)!;
    const duplicated = valid(produce(grouped, copy.recipe));
    expect(ids(duplicated, copy.id)).toHaveLength(2);
    // The headline's three tracks (opacity, blur, y) and the call to action's two come along.
    expect(duplicated.timelines[0]!.tracks.length).toBe(project.timelines[0]!.tracks.length + 5);
    const removed = valid(produce(duplicated, deleteElements([copy.id])));
    expect(removed.elements).toHaveLength(grouped.elements.length);
    expect(removed.timelines[0]!.tracks.length).toBe(project.timelines[0]!.tracks.length);
  });
});

describe("alignment", () => {
  it("aligns several layers to their shared bounds", () => {
    const next = valid(produce(sample(), align(["eyebrow", "orb"], "top")));
    expect(get(next, "eyebrow").frame.y).toBe(200);
    expect(get(next, "orb").frame.y).toBe(200);
  });

  it("centres a single layer on the artboard", () => {
    const next = valid(produce(sample(), align(["orb"], "hcenter")));
    expect(get(next, "orb").frame.x).toBe(555);
  });

  it("distributes three or more layers with equal gaps", () => {
    let project = sample();
    project = produce(project, (draft) => {
      get(draft, "eyebrow").frame.y = 0;
      get(draft, "headline").frame.y = 100;
      get(draft, "cta").frame.y = 600;
    });
    const next = produce(project, distribute(["eyebrow", "headline", "cta"], "vertical"));
    // eyebrow 0–32, cta 600–664: total span 664, sizes 32 + 120 + 64 = 216, gap 224.
    expect(get(next, "headline").frame.y).toBe(256);
  });
});
