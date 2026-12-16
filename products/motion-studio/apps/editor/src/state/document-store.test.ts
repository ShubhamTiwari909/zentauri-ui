import { ProjectSchema, loadProject } from "@motion-studio/core";
import { heroEntrance } from "@motion-studio/fixtures";
import { describe, expect, it, vi } from "vitest";
import { createDocumentStore, HISTORY_LIMIT } from "./document-store";

const fresh = () => createDocumentStore("hero-entrance", loadProject(heroEntrance));
const headline = (store: ReturnType<typeof fresh>) =>
  store.getState().project!.elements.find((element) => element.id === "headline")!;

describe("document store", () => {
  it("skips project validation for 100 drag updates on a repeating scene", () => {
    const store = fresh();
    store.getState().change("Repeat", (draft) => {
      draft.timelines[0]!.playback = { plays: 2, direction: "normal", gapMs: 0 };
    });
    const parse = vi.spyOn(ProjectSchema, "safeParse");
    try {
      for (let i = 0; i < 100; i++)
        store.getState().change("Drag", (draft) => {
          draft.elements[0]!.frame.x = i;
        });
      expect(parse).not.toHaveBeenCalled();
      store.getState().change("Timing", (draft) => {
        draft.timelines[0]!.playback!.plays = 3;
      });
      expect(parse).toHaveBeenCalledTimes(1);
    } finally {
      parse.mockRestore();
    }
  });
  it("applies a change and undoes it", () => {
    const store = fresh();
    const before = store.getState().project;
    store.getState().change("Move headline", (draft) => {
      draft.elements.find((e) => e.id === "headline")!.frame.x = 200;
    });
    expect(headline(store).frame.x).toBe(200);
    expect(store.getState().past).toHaveLength(1);

    store.getState().undo();
    expect(headline(store).frame.x).toBe(120);
    expect(store.getState().project).toEqual(before);
    expect(store.getState().future).toHaveLength(1);
  });

  it("redoes an undone change, and a new change clears redo", () => {
    const store = fresh();
    const move = (x: number) =>
      store.getState().change("Move headline", (draft) => {
        draft.elements.find((e) => e.id === "headline")!.frame.x = x;
      });
    move(200);
    store.getState().undo();
    store.getState().redo();
    expect(headline(store).frame.x).toBe(200);

    store.getState().undo();
    move(300);
    expect(store.getState().future).toHaveLength(0);
    store.getState().redo();
    expect(headline(store).frame.x).toBe(300);
  });

  it("merges changes that share a coalesce key into one undo step", () => {
    const store = fresh();
    for (const x of [130, 140, 150, 160]) {
      store.getState().change(
        "Drag headline",
        (draft) => {
          draft.elements.find((e) => e.id === "headline")!.frame.x = x;
        },
        { coalesceKey: "drag-1" },
      );
    }
    expect(store.getState().past).toHaveLength(1);
    store.getState().undo();
    expect(headline(store).frame.x).toBe(120);
    store.getState().redo();
    expect(headline(store).frame.x).toBe(160);
  });

  it("records nothing for a change that changes nothing", () => {
    const store = fresh();
    store.getState().change("No-op", (draft) => {
      draft.elements.find((e) => e.id === "headline")!.frame.x = 120;
    });
    expect(store.getState().past).toHaveLength(0);
  });

  it("keeps structural sharing: untouched elements stay the same object", () => {
    const store = fresh();
    const orbBefore = store.getState().project!.elements.find((e) => e.id === "orb");
    store.getState().change("Rename headline", (draft) => {
      draft.elements.find((e) => e.id === "headline")!.name = "Title";
    });
    expect(store.getState().project!.elements.find((e) => e.id === "orb")).toBe(orbBefore);
  });

  it(`caps history at ${HISTORY_LIMIT} steps`, () => {
    const store = fresh();
    for (let i = 0; i < HISTORY_LIMIT + 25; i++) {
      store.getState().change(`Step ${i}`, (draft) => {
        draft.elements.find((e) => e.id === "headline")!.frame.y = i;
      });
    }
    expect(store.getState().past).toHaveLength(HISTORY_LIMIT);
  });

  it("does nothing on undo or redo with empty history", () => {
    const store = fresh();
    const before = store.getState().project;
    store.getState().undo();
    store.getState().redo();
    expect(store.getState().project).toBe(before);
  });

  it("clears history when another document opens", () => {
    const store = fresh();
    store.getState().change("Move", (draft) => {
      draft.elements.find((e) => e.id === "headline")!.frame.x = 1;
    });
    store.getState().open("other", loadProject(heroEntrance));
    expect(store.getState().fileName).toBe("other");
    expect(store.getState().past).toHaveLength(0);
  });

  it("keeps the load error when a file fails to load", () => {
    const store = createDocumentStore("broken", loadProject({ schemaVersion: 99 }));
    expect(store.getState().project).toBeNull();
    expect(store.getState().loadError?.message).toMatch(/newer than this editor supports/);
  });
});
