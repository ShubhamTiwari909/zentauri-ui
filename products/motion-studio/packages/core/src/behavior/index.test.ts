import { expect, it } from "vitest";
import { replayBehavior, BehaviorSchema, behaviorMachine } from "./index";
const behavior = BehaviorSchema.parse({ version: 1, preset: "magnetic" });
it("preserves focus through the R5 sequence and reverses continuously", () => {
  const events = [
    { at: 0, type: "enter" },
    { at: 20, type: "focus" },
    { at: 40, type: "leave" },
    { at: 75, type: "press", key: " " },
    { at: 90, type: "release", key: " " },
    { at: 120, type: "blur" },
  ] as const;
  const trace = replayBehavior({ behavior, events: [...events] });
  expect(trace.map((e) => e.state)).toEqual([
    "engaged",
    "engaged",
    "engaged",
    "pressed",
    "engaged",
    "idle",
  ]);
  expect(trace[3]!.pose.scale).toBeCloseTo(1.02);
  expect(() => replayBehavior({ behavior, events: [...events].reverse() })).toThrow();
});
it("isolates pointer ownership and records velocity, cancellation and instant transitions", () => {
  const m = behaviorMachine({ ...behavior, preset: "dragY", durationMs: 0 });
  const d = m.reduce(m.initial, { type: "down", at: 10, id: 0, x: 0, y: 10 });
  expect(m.pose(d, 10).scale).toBe(0.96);
  expect(m.reduce(d, { type: "cancel", at: 20, id: 1, x: 0, y: 60 }).pointer).toBe(0);
  expect(m.reduce(d, { type: "up", at: 20, id: 0, x: 0, y: 60 })).toMatchObject({
    swipe: 1,
    velocity: 5,
    pointer: null,
  });
  expect(m.reduce(d, { type: "escape", at: 20 }).name).toBe("idle");
  expect(m.normalize(-500, 40)).toBe(-1);
});

import { loadProject, planOperations, ProjectSchema } from "../index";
import sample from "../../../../examples/controls.motionstudio.json" with { type: "json" };
it("requires v10, free transform ownership and bounded parameters", () => {
  expect(loadProject({ ...sample, schemaVersion: 9 }).ok).toBe(false);
  const project = ProjectSchema.parse(sample);
  expect(
    planOperations(project, [
      { op: "setBehavior", target: "cta0", behavior: { ...behavior, maxTravelPx: 13 } },
    ]).ok,
  ).toBe(false);
  project.elements[0]!.frame.rotation = 2;
  expect(ProjectSchema.safeParse(project).success).toBe(false);
});
