import { describe, expect, it } from "vitest";
import {
  isHidden,
  isLocked,
  loadProject,
  ProjectSchema,
  resolveForPlayback,
  sampleProject,
  SCHEMA_VERSION,
  withoutHidden,
  type Project,
  type ProjectInput,
} from "./index";

const box = (id: string, parentId?: string) => ({
  id,
  name: id[0]!.toUpperCase() + id.slice(1),
  type: "rect" as const,
  frame: { x: 0, y: 0, width: 20, height: 20 },
  ...(parentId && { parentId }),
});

function input(): ProjectInput {
  return {
    schemaVersion: SCHEMA_VERSION,
    project: { name: "Layers", width: 800, height: 600 },
    elements: [
      box("backdrop"),
      { ...box("list"), type: "group" },
      box("first", "list"),
      box("second", "list"),
      box("third", "list"),
      {
        id: "guide",
        name: "Guide",
        type: "path",
        d: "M0 0 L100 0",
        viewBox: [0, 0, 100, 50],
        frame: { x: 100, y: 100, width: 200, height: 100 },
      },
      { ...box("ball"), type: "ellipse" },
      box("card"),
    ],
    timelines: [
      {
        id: "intro",
        name: "Intro",
        trigger: { type: "load" },
        tracks: [
          {
            id: "list-opacity",
            target: "list",
            property: "opacity",
            stagger: { each: 100, from: "first" },
            keyframes: [
              { t: 0, v: 0 },
              { t: 400, v: 1 },
            ],
          },
          {
            id: "ball-along",
            target: "ball",
            property: "along",
            path: { target: "guide" },
            keyframes: [
              { t: 0, v: 0 },
              { t: 1000, v: 1 },
            ],
          },
        ],
      },
      {
        id: "lift",
        name: "Lift",
        trigger: { type: "hover", target: "card" },
        tracks: [
          {
            id: "card-scale",
            target: "card",
            property: "scale",
            keyframes: [
              { t: 0, v: 1 },
              { t: 200, v: 1.1 },
            ],
          },
        ],
      },
    ],
  };
}

function load(...flags: [string, "hidden" | "locked"][]): Project {
  const doc = input();
  for (const [id, flag] of flags) doc.elements.find((element) => element.id === id)![flag] = true;
  const result = loadProject(doc);
  if (!result.ok) throw result.error;
  return result.project;
}

const ids = (project: Project) => project.elements.map((element) => element.id);
const at = (project: Project, t: number) => sampleProject(resolveForPlayback(project), t);

describe("locked and hidden layers (schema v7)", () => {
  it("pass down to the layers inside a group", () => {
    const project = load(["list", "locked"], ["list", "hidden"]);
    expect(isLocked(project, "second")).toBe(true);
    expect(isHidden(project, "second")).toBe(true);
    expect(isLocked(project, "card")).toBe(false);
    expect(isHidden(project, "card")).toBe(false);
  });

  it("are stored only when set", () => {
    const doc = input();
    (doc.elements[0] as { hidden?: unknown }).hidden = false;
    expect(ProjectSchema.safeParse(doc).success).toBe(false);
  });

  it("leave a project with nothing hidden as it is", () => {
    const project = load(["card", "locked"]);
    expect(withoutHidden(project).project).toBe(project);
  });

  it("leave hidden layers, what's inside them and their tracks out", () => {
    const { project, leftOut } = withoutHidden(load(["list", "hidden"]));
    expect(ids(project)).toEqual(["backdrop", "guide", "ball", "card"]);
    const targets = project.timelines.flatMap((timeline) => timeline.tracks.map((t) => t.target));
    expect(targets).not.toContain("list");
    expect(leftOut).toEqual({ layers: ["List"], timelines: [] });
  });

  it("leave out a timeline that a hidden layer triggers, and say so", () => {
    const { project, leftOut } = withoutHidden(load(["card", "hidden"]));
    expect(project.timelines.map((timeline) => timeline.id)).toEqual(["intro"]);
    expect(leftOut).toEqual({ layers: ["Card"], timelines: ["Lift"] });
  });

  it("keep a staggered group's delays when one of its layers is hidden", () => {
    const shown = load();
    const project = withoutHidden(load(["first", "hidden"])).project;
    for (const t of [0, 150, 250, 450]) {
      for (const id of ["second", "third"])
        expect(at(project, t).get(id), `${id} at ${t}`).toEqual(at(shown, t).get(id));
      expect(at(project, t).has("first")).toBe(false);
    }
  });

  it("let a layer keep following a hidden path, as an invisible guide", () => {
    const shown = load();
    const project = withoutHidden(load(["guide", "hidden"])).project;
    expect(ids(project)).not.toContain("guide");
    for (const t of [0, 300, 650, 1000])
      expect(at(project, t).get("ball"), `at ${t}`).toEqual(at(shown, t).get("ball"));
  });
});
