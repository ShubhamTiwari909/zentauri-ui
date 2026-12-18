import { expect, it } from "vitest";
import { ProjectSchema, SCHEMA_VERSION } from "../schema";

const project = (type: "group" | "rect") => ({
  schemaVersion: SCHEMA_VERSION,
  project: { name: "Shadow", width: 400, height: 200 },
  elements: [{ id: "card", name: "Card", type, frame: { x: 20, y: 20, width: 200, height: 100 } }],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      tracks: [
        {
          id: "card-shadowmix",
          target: "card",
          property: "shadowMix",
          keyframes: [
            { t: 0, v: 0 },
            { t: 600, v: 1 },
          ],
        },
      ],
    },
  ],
});

it("tells a group's author to use a child layer for a shadow effect", () => {
  const result = ProjectSchema.safeParse(project("group"));
  expect(result.success).toBe(false);
  const message = result.error?.issues.map((i) => i.message).join("\n") ?? "";
  expect(message).toContain('"card" is a group');
  expect(message).toContain("rect, image or ellipse");
  expect(message).toContain("choose one of its child layers");
});

it("names the layer kinds an effect needs without blaming a solid layer's type", () => {
  const result = ProjectSchema.safeParse(project("rect"));
  expect(result.success).toBe(false);
  const message = result.error?.issues.map((i) => i.message).join("\n") ?? "";
  expect(message).toContain('"card" is a rect');
  expect(message).not.toContain("child layers");
});
