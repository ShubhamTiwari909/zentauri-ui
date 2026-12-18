import { it, expect } from "vitest";
import { ProjectSchema } from "../schema";
import { projectDuration } from "../sample";
import { planDirection, launch, scenes, styles } from "./index";
const source = ProjectSchema.parse({
  schemaVersion: 11,
  project: { name: "Launch", width: 1440, height: 900 },
  elements: [],
  timelines: [],
});
it("keeps the twelve second launch editable and never edits the input", () => {
  expect(scenes(launch).map((s) => s.end)).toEqual([1500, 5000, 9500, 12000]);
  for (const style of Object.keys(styles) as (keyof typeof styles)[])
    for (const variant of ["rise", "slide"] as const) {
      const result = planDirection(source, {
        op: "directMotion",
        brief: { ...launch, style },
        variant,
        fits: [],
      });
      if (!result.ok) throw Error(JSON.stringify(result.issues));
      expect(projectDuration(result.project)).toBe(12000);
      expect(result.project.timelines[0]?.tracks).toHaveLength(8);
    }
  expect(source.elements).toHaveLength(0);
});

it("keeps existing layers locked, rejects remote assets and limits repairs", () => {
  const base = { id: "logo", name: "Kit", frame: { x: 0, y: 0, width: 80, height: 60 }, style: {} };
  const operation = {
    op: "directMotion" as const,
    brief: launch,
    variant: "rise" as const,
    fits: [],
  };
  const locked = planDirection(
    { ...source, elements: [{ ...base, type: "rect", locked: true }] },
    operation,
  );
  expect(locked).toMatchObject({ ok: false, issues: [{ code: "ROLE_OWNED", itemId: "logo" }] });
  const remote = planDirection(
    {
      ...source,
      elements: [{ ...base, type: "image", src: "https://example.invalid/logo.png", alt: "Kit" }],
    },
    operation,
  );
  expect(remote.ok).toBe(false);
  expect(
    planDirection(source, { ...operation, brief: { ...launch, maxRevisions: 0 }, fits: ["cta"] }),
  ).toMatchObject({ ok: false, issues: [{ code: "DIRECTION_BUDGET" }] });
});
