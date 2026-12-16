import { describe, expect, it } from "vitest";
import { validate } from "./validate";
import {
  addElement,
  addTimeline,
  addTrack,
  EditError,
  newDraft,
  removeElement,
  removeKeyframe,
  removeTimeline,
  removeTrack,
  setKeyframe,
  toDraft,
  updateElement,
  updateTimeline,
  updateTrack,
  Workspace,
  type Draft,
} from "./workspace";

/** A card group with a label inside, faded in on load and lifted on hover. */
function cardProject(): Draft {
  const draft = newDraft("Card", 800, 450);
  addElement(draft, {
    id: "card",
    name: "Card",
    type: "group",
    frame: { x: 200, y: 100, width: 400, height: 250 },
  });
  addElement(draft, {
    id: "card-bg",
    name: "Background",
    type: "rect",
    parentId: "card",
    frame: { x: 0, y: 0, width: 400, height: 250 },
    style: { backgroundColor: "#1b2030", borderRadius: 16 },
  });
  addElement(draft, {
    id: "card-title",
    name: "Title",
    type: "text",
    content: "Hello",
    parentId: "card",
    frame: { x: 24, y: 24, width: 352, height: 48 },
    style: { color: "#ffffff", fontSize: 32 },
  });
  addTimeline(draft, { id: "intro", name: "Intro", trigger: { type: "load" } });
  addTrack(draft, "intro", {
    id: "card-opacity",
    target: "card",
    property: "opacity",
    keyframes: [
      { t: 0, v: 0, ease: "easeOut" },
      { t: 400, v: 1 },
    ],
  });
  addTimeline(draft, { id: "lift", name: "Lift", trigger: { type: "hover", target: "card" } });
  addTrack(draft, "lift", {
    id: "title-y",
    target: "card-title",
    property: "y",
    keyframes: [
      { t: 0, v: 0, ease: "easeOut" },
      { t: 200, v: -6 },
    ],
  });
  return draft;
}

describe("editing a draft", () => {
  it("builds a valid project", () => {
    const result = validate(cardProject());
    expect(result.ok).toBe(true);
  });

  it("adds elements on top of the stack, or at an index", () => {
    const draft = cardProject();
    addElement(
      draft,
      { id: "under", name: "Under", type: "rect", frame: { x: 0, y: 0, width: 1, height: 1 } },
      0,
    );
    expect(draft.elements[0]!.id).toBe("under");
    expect(draft.elements.at(-1)!.id).toBe("card-title");
  });

  it("refuses a duplicate or missing id", () => {
    const draft = cardProject();
    expect(() => addElement(draft, { id: "card", name: "Again", type: "rect" })).toThrow(EditError);
    expect(() => addElement(draft, { name: "No id", type: "rect" })).toThrow(/needs an "id"/);
    expect(() =>
      addTimeline(draft, { id: "intro", name: "Again", trigger: { type: "load" } }),
    ).toThrow(/already exists/);
    expect(() => addTrack(draft, "intro", { id: "card-opacity" })).toThrow(/already has a track/);
  });

  it("merges frame and style and removes fields set to null", () => {
    const draft = cardProject();
    updateElement(draft, "card-bg", {
      frame: { width: 420 },
      style: { borderRadius: null, backgroundColor: "#222222" },
      name: "Card background",
    });
    const element = draft.elements.find((e) => e.id === "card-bg")!;
    expect(element.frame).toEqual({ x: 0, y: 0, width: 420, height: 250 });
    expect(element.style).toEqual({ backgroundColor: "#222222" });
    expect(element.name).toBe("Card background");
  });

  it("renames an element everywhere it's referred to", () => {
    const draft = cardProject();
    updateElement(draft, "card", { id: "tile" });
    expect(draft.elements.filter((e) => e.parentId === "tile")).toHaveLength(2);
    expect(draft.timelines[0]!.tracks[0]!.target).toBe("tile");
    expect(draft.timelines[1]!.trigger).toEqual({ type: "hover", target: "tile" });
    expect(validate(draft).ok).toBe(true);
  });

  it("moves an element in the stack", () => {
    const draft = cardProject();
    updateElement(draft, "card-title", {}, 0);
    expect(draft.elements.map((e) => e.id)).toEqual(["card-title", "card", "card-bg"]);
  });

  it("removes an element with its children, their tracks and the timelines they trigger", () => {
    const draft = cardProject();
    const summary = removeElement(draft, "card");
    expect(draft.elements).toEqual([]);
    expect(draft.timelines.map((t) => t.id)).toEqual(["intro"]);
    expect(draft.timelines[0]!.tracks).toEqual([]);
    expect(summary).toContain('"card-title"');
    expect(summary).toContain("lift");
    expect(validate(draft).ok).toBe(true);
  });

  it("replaces a timeline's trigger whole", () => {
    const draft = cardProject();
    updateTimeline(draft, "lift", {
      trigger: { type: "click", target: "card", action: "restart" },
    });
    expect(draft.timelines[1]!.trigger).toEqual({
      type: "click",
      target: "card",
      action: "restart",
    });
    updateTimeline(draft, "lift", { trigger: { type: "load" } });
    expect(draft.timelines[1]!.trigger).toEqual({ type: "load" });
  });

  it("updates and removes tracks and timelines", () => {
    const draft = cardProject();
    updateTrack(draft, "intro", "card-opacity", { stagger: { each: 80, from: "first" } });
    expect(draft.timelines[0]!.tracks[0]!.stagger).toEqual({ each: 80, from: "first" });
    updateTrack(draft, "intro", "card-opacity", { stagger: null });
    expect(draft.timelines[0]!.tracks[0]).not.toHaveProperty("stagger");
    removeTrack(draft, "intro", "card-opacity");
    expect(draft.timelines[0]!.tracks).toEqual([]);
    removeTimeline(draft, "intro");
    expect(draft.timelines.map((t) => t.id)).toEqual(["lift"]);
  });

  it("sets keyframes in time order and replaces one at the same time", () => {
    const draft = cardProject();
    setKeyframe(draft, "intro", "card-opacity", { t: 200, v: 0.5 });
    setKeyframe(draft, "intro", "card-opacity", { t: 400, v: 0.9 });
    const keys = draft.timelines[0]!.tracks[0]!.keyframes;
    expect(keys).toEqual([
      { t: 0, v: 0, ease: "easeOut" },
      { t: 200, v: 0.5 },
      { t: 400, v: 0.9 },
    ]);
    removeKeyframe(draft, "intro", "card-opacity", 200);
    expect(draft.timelines[0]!.tracks[0]!.keyframes.map((k) => k.t)).toEqual([0, 400]);
    expect(() => removeKeyframe(draft, "intro", "card-opacity", 999)).toThrow(/no key at 999 ms/);
  });

  it("names what exists when a lookup fails", () => {
    const draft = cardProject();
    expect(() => updateElement(draft, "nope", {})).toThrow(
      'No element "nope". Elements: card, card-bg, card-title.',
    );
    expect(() => addTrack(draft, "nope", { id: "x" })).toThrow("Timelines: intro, lift.");
    expect(() => setKeyframe(draft, "intro", "nope", { t: 0, v: 1 })).toThrow(
      "Tracks: card-opacity.",
    );
  });

  it("turns any object into a draft without losing fields", () => {
    const draft = toDraft({ schemaVersion: 11, project: { name: "X" }, extensions: { gsap: {} } });
    expect(draft.elements).toEqual([]);
    expect(draft.timelines).toEqual([]);
    expect(draft.extensions).toEqual({ gsap: {} });
    expect(() => toDraft([])).toThrow(EditError);
  });
});

describe("the workspace", () => {
  it("gives each project a unique id from its name", () => {
    const workspace = new Workspace();
    expect(workspace.open(newDraft("Hero entrance", 10, 10), "Hero entrance")).toBe(
      "hero-entrance",
    );
    expect(workspace.open(newDraft("Hero entrance", 10, 10), "Hero entrance")).toBe(
      "hero-entrance-2",
    );
    expect(workspace.open(newDraft("2024", 10, 10), "2024")).toBe("p-2024");
    expect(workspace.list().map((p) => p.projectId)).toEqual([
      "hero-entrance",
      "hero-entrance-2",
      "p-2024",
    ]);
    expect(() => workspace.get("missing")).toThrow(/Open projects: hero-entrance/);
  });
});

it("collapses long separators and trims both ends of project IDs", () => {
  const workspace = new Workspace();
  const draft = newDraft("Demo", 800, 450);
  const run = "-".repeat(100_000);
  expect(workspace.open(draft, run + "2" + run + "Cards" + run)).toBe("p-2-cards");
  expect(workspace.open(draft, run)).toBe("project");
});
