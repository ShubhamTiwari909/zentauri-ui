import { afterEach, expect, it, vi } from "vitest";
import { loadProject, planOperations } from "@motion-studio/core";
import { heroEntrance } from "@motion-studio/fixtures";
import { documentStore } from "../../state/document-store";
import { applyRetime } from "../../state/retime";
import { tryRuntime, useTryStore } from "../../state/try-runtime";

afterEach(() => {
  tryRuntime.stop();
  vi.unstubAllGlobals();
});
it("rejects stale timing previews when the marker was deleted", () => {
  const load = loadProject(heroEntrance);
  if (!load.ok) throw load.error;
  load.project.timelines[0]!.markers = [{ id: "beat", label: "Beat", t: 250 }];
  documentStore.getState().open("hero", load);
  const source = documentStore.getState().project!;
  const candidate = planOperations(source, [
    {
      op: "alignMarker",
      timelineId: "intro",
      markerId: "beat",
      edge: "start",
      offsetMs: 50,
      trackIds: ["orb-scale"],
    },
  ]);
  if (!candidate.ok) throw Error("Preview failed");
  documentStore.getState().change("Delete marker", (draft) => {
    draft.timelines[0]!.markers = [];
  });
  expect(() => applyRetime(source, candidate.project, "intro", [])).toThrow(/changed/);
  expect(documentStore.getState().past).toHaveLength(1);
});
it("rests at the terminal pose in reduced-motion Try, including replay", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  const load = loadProject(heroEntrance);
  if (!load.ok) throw load.error;
  load.project.timelines[0]!.playback = { plays: 3, gapMs: 100, direction: "alternate" };
  tryRuntime.start(load.project);
  expect(useTryStore.getState().times.intro).toBe(5000);
  tryRuntime.replayLoad(load.project);
  expect(useTryStore.getState().times.intro).toBe(5000);
});
