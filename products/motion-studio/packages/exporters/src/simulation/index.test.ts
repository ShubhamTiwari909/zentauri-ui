import { it, expect } from "vitest";
import { bakeSimulation, ProjectSchema } from "@motion-studio/core";
import { EXPORT_TARGETS, analyzeExport, exportProject } from "../index";

it("rejects live simulation input and preserves every baked layer", () => {
  const spec = { version: 1, kind: "confetti", seed: 42, count: 3, durationMs: 1500 } as const;
  const baked = bakeSimulation({ op: "bakeSimulation", spec });
  const project = ProjectSchema.parse({
    schemaVersion: 11,
    project: { name: "Burst", width: 640, height: 400 },
    elements: baked.elements,
    timelines: [baked.timeline],
  });
  const live = { ...project, simulation: spec };
  for (const target of EXPORT_TARGETS) {
    expect(analyzeExport(live, target).decision).toBe("block");
    expect(() => exportProject(live, target)).toThrow(/Unbaked simulation/);
    const report = analyzeExport(project, target);
    expect(report.decision).toBe("allow");
    expect(report.omittedIds).toEqual([]);
  }
});
