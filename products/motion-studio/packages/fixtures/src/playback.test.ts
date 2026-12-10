import {
  createReferencePlayer,
  loadProject,
  projectDuration,
  sampleProject,
  type Project,
  type Ticker,
} from "@motion-studio/core";
import { describe, expect, it } from "vitest";
import { heroEntrance } from "./index";

function load(): Project {
  const result = loadProject(heroEntrance);
  if (!result.ok) throw result.error;
  return result.project;
}

/** Steps a reference player through a whole run at 60 fps and samples the project every frame. */
function playHeadless(project: Project) {
  let now = 0;
  let pending: ((now: number) => void) | null = null;
  const ticker: Ticker = {
    now: () => now,
    request: (callback) => {
      pending = callback;
      return 1;
    },
    cancel: () => {
      pending = null;
    },
  };
  const player = createReferencePlayer({ duration: projectDuration(project), ticker });
  const frames: { time: number; values: ReturnType<typeof sampleProject> }[] = [];
  player.subscribe((p) => frames.push({ time: p.time, values: sampleProject(project, p.time) }));
  player.play();
  while (pending) {
    const run: (now: number) => void = pending;
    pending = null;
    now += 1000 / 60;
    run(now);
  }
  return { player, frames };
}

describe("headless playback of the Hero entrance sample", () => {
  const project = load();

  it("runs 1.6 s and stops on the last frame", () => {
    const { player, frames } = playHeadless(project);
    expect(projectDuration(project)).toBe(1600);
    expect(player.playing).toBe(false);
    expect(player.time).toBe(1600);
    expect(frames.length).toBeGreaterThan(90);
  });

  it("starts every element at its first key and ends at its last", () => {
    const start = sampleProject(project, 0);
    const end = sampleProject(project, projectDuration(project));
    expect(start.get("headline")).toEqual({ opacity: 0, y: 48, blur: 12 });
    expect(end.get("headline")).toEqual({ opacity: 1, y: 0, blur: 0 });
    expect(start.get("orb")).toEqual({ scale: 0.6, opacity: 0 });
    expect(end.get("cta")).toEqual({ opacity: 1, backgroundColor: "#ff6a3d" });
  });

  it("moves the headline monotonically through the run", () => {
    const { frames } = playHeadless(project);
    const ys = frames.map((frame) => frame.values.get("headline")?.y as number);
    // Allow float noise at the 1e-9 px level; anything larger is a real reversal.
    for (let i = 1; i < ys.length; i++) expect(ys[i]).toBeLessThanOrEqual(ys[i - 1]! + 1e-9);
  });

  it("crossfades the call to action's fill between 1.1 s and 1.6 s", () => {
    const mid = sampleProject(project, 1350).get("cta")?.backgroundColor;
    expect(mid).toMatch(/^#[0-9a-f]{6}$/);
    expect(mid).not.toBe("#16130f");
    expect(mid).not.toBe("#ff6a3d");
  });
});
