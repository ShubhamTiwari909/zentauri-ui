import { describe, expect, it } from "vitest";
import { snapTargets, snapTime } from "./snap";

describe("snapTime", () => {
  it("lands on the nearest target within the threshold", () => {
    expect(snapTime(497, [0, 500, 1000], 20)).toEqual({ t: 500, snappedTo: 500 });
    expect(snapTime(520, [500, 530], 40)).toEqual({ t: 530, snappedTo: 530 });
  });

  it("leaves the time alone when nothing is close", () => {
    expect(snapTime(700, [0, 500, 1000], 20)).toEqual({ t: 700, snappedTo: null });
  });
});

describe("snapTargets", () => {
  it("includes the playhead, markers, keys and every footage line, without duplicates", () => {
    const targets = snapTargets({
      playheadMs: 500,
      markerTimes: [300],
      keyTimes: [300, 1200],
      footageMs: 500,
      spanMs: 1500,
    });
    expect(targets.sort((a, b) => a - b)).toEqual([0, 300, 500, 1000, 1200, 1500]);
  });
});
