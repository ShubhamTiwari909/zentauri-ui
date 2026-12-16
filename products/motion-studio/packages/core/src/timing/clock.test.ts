import { expect, it } from "vitest";
import { alignmentDelta } from "./align";
import { playbackPosition, markerTimes, sequenceDuration, PlaybackSchema } from "./clock";
import type { Project, Track } from "../schema";
const policy = PlaybackSchema.parse({ plays: 3, direction: "alternate", gapMs: 100 });
it("holds and mirrors the whole pass across both gaps", () => {
  expect(sequenceDuration(600, policy)).toBe(2000);
  for (const [t, ...expected] of [
    [0, 0, 0, 1],
    [600, 599, 600, 600],
    [700, 600, 600, 599],
    [1300, 1, 0, 0],
    [1400, 0, 0, 1],
    [2000, 599, 600, 600],
  ]) {
    expect([-1, 0, 1].map((i) => playbackPosition(t! + i, 600, policy).localMs)).toEqual(expected);
  }
  expect(playbackPosition(650, 600, policy)).toMatchObject({ gap: true, localMs: 600 });
  expect(playbackPosition(1000, 600, policy).localMs).toBe(300);
  expect(playbackPosition(1300, 600, { ...policy, plays: 2 }).localMs).toBe(0);
  expect(markerTimes(100, 600, policy)).toEqual([100, 1200, 1500]);
  expect(markerTimes(600, 600, { ...policy, gapMs: 0 })).toEqual([600, 600, 1800]);
});
it("restarts without wrapping at the terminal frame", () => {
  const p = PlaybackSchema.parse({ plays: 2 });
  expect([599, 600, 601, 1199, 1200, 1201].map((t) => playbackPosition(t, 600, p).localMs)).toEqual(
    [599, 0, 1, 599, 600, 600],
  );
  for (const d of [0, Infinity, Number.MAX_SAFE_INTEGER])
    expect(() => sequenceDuration(d, p)).toThrow();
  for (const v of [{ plays: 101 }, { gapMs: -1 }, { plays: 1.5 }, { gapMs: 60001 }])
    expect(PlaybackSchema.safeParse(v).success).toBe(false);
});
it("moves entire tracks in integer milliseconds", () => {
  const tracks = [
    {
      keyframes: [
        { t: 250, v: 1 },
        { t: 650, v: 2 },
      ],
    },
  ] as Track[];
  expect(alignmentDelta({} as Project, tracks, "start", 950)).toBe(700);
  expect(alignmentDelta({} as Project, tracks, "end", 100)).toBeNull();
});

it("accounts for the earliest centered child without permitting negative keys", () => {
  const project = {
    elements: [1, 2, 3, 4].map((id) => ({ id: String(id), parentId: "group" })),
  } as unknown as Project;
  const tracks = [
    {
      target: "group",
      stagger: { from: "center", each: 100 },
      keyframes: [
        { t: 100, v: 0 },
        { t: 400, v: 1 },
      ],
    },
  ] as Track[];
  expect(alignmentDelta(project, tracks, "start", 500)).toBe(350);
  expect(alignmentDelta(project, tracks, "end", 500)).toBe(-50);
  expect(alignmentDelta(project, tracks, "start", 10)).toBeNull();
  expect(alignmentDelta({ ...project, elements: [] }, tracks, "start", 500)).toBe(400);
});
