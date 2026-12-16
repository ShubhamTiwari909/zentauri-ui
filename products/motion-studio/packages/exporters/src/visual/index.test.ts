import { expect, it } from "vitest";
import { ProjectSchema } from "@motion-studio/core";
import { diagnoseScene, probeTimes } from "./index";
it("probes repeat gaps, keys and both sides of discontinuities", () => {
  const scene = ProjectSchema.parse({
    schemaVersion: 11,
    project: { name: "test", width: 320, height: 240 },
    elements: [
      { id: "child", name: "Child", type: "rect", frame: { x: 0, y: 0, width: 40, height: 40 } },
    ],
    timelines: [
      {
        id: "move",
        name: "Move",
        trigger: { type: "load" },
        playback: { plays: 2, gapMs: 40, direction: "normal" },
        tracks: [
          {
            id: "x",
            target: "child",
            property: "x",
            keyframes: [
              { t: 0, v: 0 },
              { t: 100, v: 50 },
            ],
          },
        ],
      },
    ],
  });
  expect(probeTimes(scene, 24)).toEqual(
    expect.arrayContaining([0, 99, 100, 101, 120, 139, 140, 141, 240]),
  );
});
it("separates clipping from sibling overlap and invisible terminal poses", () => {
  const stage = { x: 0, y: 0, width: 320, height: 240 };
  const parent = {
    ...stage,
    width: 60,
    id: "p",
    parent: null,
    clips: true,
    opacity: 1,
    missing: false,
  };
  const child = { ...parent, id: "a", x: 10, parent: "p" };
  const issues = diagnoseScene(
    { stage, layers: [parent, child, { ...child, id: "b" }, { ...child, id: "end", opacity: 0 }] },
    320,
    240,
    true,
  );
  expect(issues.map((i) => [i.code, i.severity])).toEqual([
    ["parent", "error"],
    ["parent", "error"],
    ["overlap", "warning"],
    ["hidden", "warning"],
  ]);
});
