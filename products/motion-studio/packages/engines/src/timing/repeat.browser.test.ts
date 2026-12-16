import { expect, it } from "vitest";
import { ProjectSchema, sampleProject } from "@motion-studio/core";
import { planWaapi } from "../waapi/plan";
import { buildWaapiAnimations } from "../waapi/player";

for (const direction of ["normal", "alternate"])
  for (const gapMs of [0, 100]) {
    it("seeks grouped stagger " + direction + " gap " + gapMs, () => {
      const frame = { x: 0, y: 0, width: 20, height: 20 };
      const children = ["one", "two"];
      const project = ProjectSchema.parse({
        schemaVersion: 11,
        project: { name: "Test", width: 200, height: 200 },
        elements: [
          { id: "row", name: "Row", type: "group", frame },
          ...children.map((id) => ({ id, name: id, type: "rect", parentId: "row", frame })),
        ],
        timelines: [
          {
            id: "entry",
            name: "Entry",
            trigger: { type: "load" },
            playback: { plays: 3, direction, gapMs },
            markers: [{ id: "beat", label: "Beat", t: 200 }],
            tracks: [
              {
                id: "fade",
                target: "row",
                property: "opacity",
                stagger: { each: 100, from: "first" },
                keyframes: [
                  { t: 0, v: 0, ease: "easeOut" },
                  { t: 500, v: 1 },
                ],
              },
            ],
          },
        ],
      });
      const plan = planWaapi(project).load;
      expect(plan.duration).toBe(1800 + 2 * gapMs);
      expect(plan.labels.map((l) => l.at)).toEqual([
        0.2,
        ((direction === "alternate" ? 1000 : 800) + gapMs) / 1000,
        (1400 + 2 * gapMs) / 1000,
      ]);
      const nodes = children.map(() => document.body.appendChild(document.createElement("div")));
      const animations = buildWaapiAnimations(plan, (id) => nodes[children.indexOf(id)]!);
      try {
        for (const t of [
          0,
          300,
          599,
          600,
          601,
          650,
          699,
          700,
          701,
          1000,
          1199,
          1200,
          1201,
          1300,
          1400,
          plan.duration,
        ]) {
          animations.forEach((a) => (a.currentTime = t));
          const expected = sampleProject(project, t);
          nodes.forEach((n, i) =>
            expect(Number(getComputedStyle(n).opacity), children[i] + " at " + t).toBeCloseTo(
              Number(expected.get(children[i]!)!.opacity),
              2,
            ),
          );
        }
      } finally {
        animations.forEach((a) => a.cancel());
        nodes.forEach((n) => n.remove());
      }
    });
  }
