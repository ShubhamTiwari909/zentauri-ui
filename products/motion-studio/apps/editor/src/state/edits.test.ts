import { loadProject, ProjectSchema, type Project } from "@motion-studio/core";
import { heroEntrance } from "@motion-studio/fixtures";
import { produce } from "immer";
import { describe, expect, it } from "vitest";
import {
  addElement,
  addImageElement,
  addMarker,
  clampKeysDelta,
  copyKeys,
  deleteKeyframes,
  deleteMarker,
  moveKeyframes,
  moveMarker,
  pasteKeys,
  renameMarker,
  setKeysEase,
  addKeyframe,
  addTrack,
  blankProject,
  deleteElement,
  deleteKeyframe,
  deleteTrack,
  duplicateElement,
  moveKeyframe,
  updateKeyframe,
} from "./edits";

function sample(): Project {
  const result = loadProject(heroEntrance);
  if (!result.ok) throw result.error;
  return result.project;
}

/** Every edit must leave a project the schema accepts. */
function valid(project: Project) {
  const parsed = ProjectSchema.safeParse(project);
  if (!parsed.success) throw new Error(JSON.stringify(parsed.error.issues, null, 2));
  return project;
}

const track = (project: Project, id: string) =>
  project.timelines.flatMap((timeline) => timeline.tracks).find((t) => t.id === id);

describe("element edits", () => {
  it("adds each element type centred, with unique ids", () => {
    let project = sample();
    for (const type of ["text", "rect", "ellipse", "text"] as const) {
      const { recipe } = addElement(project, type);
      project = valid(produce(project, recipe));
    }
    const ids = project.elements.map((element) => element.id);
    expect(ids).toContain("text-1");
    expect(ids).toContain("text-2");
    const ellipse = project.elements.find((element) => element.id === "ellipse-1")!;
    expect(ellipse.frame.x + ellipse.frame.width / 2).toBe(720);
  });

  it("adds an image scaled to fit and centred", () => {
    const project = sample();
    const result = addImageElement(project, {
      src: "data:image/png;base64,AAAA",
      alt: "Mountain",
      width: 2400,
      height: 1600,
    });
    const next = valid(produce(project, result.recipe));
    const image = next.elements.find((element) => element.id === result.id)!;
    expect(image.type).toBe("image");
    expect(image.name).toBe("Mountain");
    expect(image.frame).toEqual({ x: 315, y: 180, width: 810, height: 540 });
  });

  it("duplicates an element with its tracks", () => {
    const project = sample();
    const result = duplicateElement(project, "headline")!;
    const next = valid(produce(project, result.recipe));
    const copies = next.timelines[0]!.tracks.filter((t) => t.target === result.id);
    expect(copies.map((t) => t.property).sort()).toEqual(["blur", "opacity", "y"]);
  });

  it("deletes an element and every track on it", () => {
    const next = valid(produce(sample(), deleteElement("cta")));
    expect(next.elements.some((element) => element.id === "cta")).toBe(false);
    expect(next.timelines[0]!.tracks.some((t) => t.target === "cta")).toBe(false);
  });
});

describe("track and keyframe edits", () => {
  it("adds a track holding the current value at the playhead and 0.5 s later", () => {
    const project = sample();
    const result = addTrack(project, "headline", "rotate", 400)!;
    const next = valid(produce(project, result.recipe));
    expect(track(next, result.id)?.keyframes).toEqual([
      { t: 400, v: 0 },
      { t: 900, v: 0 },
    ]);
  });

  it("refuses a second track for the same property", () => {
    expect(addTrack(sample(), "headline", "opacity", 0)).toBeNull();
  });

  it("adds a key with the value the track has there, keeping times sorted", () => {
    const next = valid(produce(sample(), addKeyframe("headline-opacity", 600)));
    const keys = track(next, "headline-opacity")!.keyframes;
    expect(keys.map((key) => key.t)).toEqual([250, 600, 950]);
    expect(keys[1]!.v).toBeGreaterThan(0);
    expect(keys[1]!.v).toBeLessThan(1);
  });

  it("doesn't add a key on top of an existing one", () => {
    const project = sample();
    expect(produce(project, addKeyframe("headline-opacity", 250))).toBe(project);
  });

  it("stops a moved key 1 ms short of its neighbour", () => {
    const next = valid(produce(sample(), moveKeyframe("headline-opacity", 250, 2000)));
    expect(track(next, "headline-opacity")!.keyframes.map((key) => key.t)).toEqual([949, 950]);
  });

  it("doesn't move a key below 0", () => {
    const next = valid(produce(sample(), moveKeyframe("eyebrow-opacity", 150, -300)));
    expect(track(next, "eyebrow-opacity")!.keyframes[0]!.t).toBe(0);
  });

  it("changes a key's value and ease; linear removes the ease", () => {
    let next = produce(sample(), updateKeyframe("headline-y", 250, { v: 80, ease: "easeIn" }));
    expect(track(next, "headline-y")!.keyframes[0]).toEqual({ t: 250, v: 80, ease: "easeIn" });
    next = valid(produce(next, updateKeyframe("headline-y", 250, { ease: "linear" })));
    expect(track(next, "headline-y")!.keyframes[0]).toEqual({ t: 250, v: 80 });
  });

  it("deleting a track's last key deletes the track", () => {
    let next = produce(sample(), deleteKeyframe("eyebrow-opacity", 150));
    expect(track(next, "eyebrow-opacity")!.keyframes).toHaveLength(1);
    next = valid(produce(next, deleteKeyframe("eyebrow-opacity", 650)));
    expect(track(next, "eyebrow-opacity")).toBeUndefined();
  });

  it("deletes a whole track", () => {
    const next = valid(produce(sample(), deleteTrack("orb-scale")));
    expect(track(next, "orb-scale")).toBeUndefined();
  });

  it("starts a blank project the schema accepts", () => {
    valid(blankProject());
  });

  it("adds the first track of a project with no timeline", () => {
    const project = { ...blankProject(), timelines: [] };
    const withBox = produce(project, addElement(project, "rect").recipe);
    const result = addTrack(withBox, "rect-1", "x", 0)!;
    const next = valid(produce(withBox, result.recipe));
    expect(next.timelines).toHaveLength(1);
  });
});

describe("several keys at once", () => {
  it("moves selected keys together, stopping short of unselected neighbours", () => {
    const project = sample();
    const keys = [
      { trackId: "headline-opacity", t: 250 },
      { trackId: "headline-y", t: 250 },
    ];
    // headline-opacity's next key is at 950: the pair can move at most +699.
    expect(clampKeysDelta(project, keys, 5000)).toBe(699);
    expect(clampKeysDelta(project, keys, -5000)).toBe(-250);
    const next = valid(produce(project, moveKeyframes(keys, 100)));
    expect(track(next, "headline-opacity")!.keyframes.map((k) => k.t)).toEqual([350, 950]);
    expect(track(next, "headline-y")!.keyframes.map((k) => k.t)).toEqual([350, 1050]);
  });

  it("moves every key of a track together, even past where the first key started", () => {
    const project = sample();
    const keys = [
      { trackId: "orb-scale", t: 0 },
      { trackId: "orb-scale", t: 1200 },
    ];
    const delta = clampKeysDelta(project, keys, 1200);
    const next = valid(produce(project, moveKeyframes(keys, delta)));
    expect(track(next, "orb-scale")!.keyframes.map((k) => k.t)).toEqual([1200, 2400]);
  });

  it("deletes several keys and empty tracks", () => {
    const next = valid(
      produce(
        sample(),
        deleteKeyframes([
          { trackId: "eyebrow-opacity", t: 150 },
          { trackId: "eyebrow-opacity", t: 650 },
          { trackId: "orb-scale", t: 0 },
        ]),
      ),
    );
    expect(track(next, "eyebrow-opacity")).toBeUndefined();
    expect(track(next, "orb-scale")!.keyframes).toHaveLength(1);
  });

  it("sets one ease on keys that start a segment and skips last keys", () => {
    const next = valid(
      produce(
        sample(),
        setKeysEase(
          [
            { trackId: "orb-opacity", t: 0 },
            { trackId: "orb-opacity", t: 600 },
          ],
          [0.3, 0, 0.2, 1],
        ),
      ),
    );
    expect(track(next, "orb-opacity")!.keyframes).toEqual([
      { t: 0, v: 0, ease: [0.3, 0, 0.2, 1] },
      { t: 600, v: 1 },
    ]);
  });

  it("copies keys from two properties and pastes them onto another element at the playhead", () => {
    const project = sample();
    const clipboard = copyKeys(project, [
      { trackId: "headline-opacity", t: 250 },
      { trackId: "headline-opacity", t: 950 },
      { trackId: "headline-y", t: 250 },
      { trackId: "headline-y", t: 1050 },
    ])!;
    const result = pasteKeys(project, "eyebrow", clipboard, 1000)!;
    const next = valid(produce(project, result.recipe));
    // eyebrow already animates opacity: pasted keys join that track. y gets a new track.
    expect(track(next, "eyebrow-opacity")!.keyframes.map((k) => k.t)).toEqual([
      150, 650, 1000, 1700,
    ]);
    expect(track(next, "eyebrow-y")!.keyframes).toEqual([
      { t: 1000, v: 48, ease: [0.16, 1, 0.3, 1] },
      { t: 1800, v: 0 },
    ]);
    expect(result.pasted).toHaveLength(4);
  });

  it("doesn't paste colour keys onto a number property or onto a missing element", () => {
    const project = sample();
    const colour = copyKeys(project, [{ trackId: "cta-bg", t: 1100 }])!;
    expect(pasteKeys(project, "ghost", colour, 0)).toBeNull();
    colour[0]!.property = "x";
    expect(pasteKeys(project, "orb", colour, 0)).toBeNull();
  });
});

describe("markers", () => {
  it("adds numbered markers at the playhead, sorted by time", () => {
    let project = sample();
    const first = addMarker(project, 800);
    project = valid(produce(project, first.recipe));
    const second = addMarker(project, 200);
    project = valid(produce(project, second.recipe));
    expect(project.timelines[0]!.markers).toEqual([
      { id: "marker-2", t: 200, label: "Marker 2" },
      { id: "marker-1", t: 800, label: "Marker 1" },
    ]);
  });

  it("moves, renames and deletes a marker", () => {
    let project = sample();
    const { id, recipe } = addMarker(project, 300);
    project = produce(project, recipe);
    project = valid(produce(project, moveMarker(id, -50)));
    project = valid(produce(project, renameMarker(id, "  Headline lands  ")));
    expect(project.timelines[0]!.markers[0]).toEqual({ id, t: 0, label: "Headline lands" });
    expect(produce(project, renameMarker(id, "   "))).toBe(project);
    project = valid(produce(project, deleteMarker(id)));
    expect(project.timelines[0]!.markers).toEqual([]);
  });
});
