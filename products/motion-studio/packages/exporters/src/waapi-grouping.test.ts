import { it, expect } from "vitest";
import { ProjectSchema } from "@motion-studio/core";
import { waapiPlan, waapiTimelineLines } from "./waapi-code";
it("keeps same-ID animations independent across load timelines", () => {
  const project = ProjectSchema.parse({
    schemaVersion: 11,
    project: { name: "Shared", width: 200, height: 100 },
    elements: [
      { id: "card", name: "Card", type: "rect", frame: { x: 0, y: 0, width: 50, height: 50 } },
    ],
    timelines: ["x", "y", "opacity"].map((property, index) => ({
      id: property,
      name: property,
      trigger: { type: "load" },
      tracks: [
        {
          id: "move",
          target: "card",
          property,
          keyframes: [
            { t: 0, v: 0, ease: ["linear", "easeIn", "easeOut"][index] },
            { t: 600, v: [10, 20, 1][index] },
          ],
        },
      ],
    })),
  });
  const plan = waapiPlan(project);
  const lines = waapiTimelineLines(plan, plan.load, "", (id) => id).join("\n");
  expect(lines.match(/animate\(/g)).toHaveLength(3);
  expect(lines).toContain("opacity");
  expect(lines).toContain("20px");
});
