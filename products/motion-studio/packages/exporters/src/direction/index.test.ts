import { expect, it } from "vitest";
import { ProjectSchema } from "@motion-studio/core";
import { launch, briefSchema } from "@motion-studio/core/direction";
import { review } from "./index";
const source = ProjectSchema.parse({
  schemaVersion: 11,
  project: { name: "Launch", width: 375, height: 812 },
  elements: [],
  timelines: [],
});
it("repeats the launch review without writing or claiming a video or visual pass", async () => {
  const result = await review(source, launch, 0);
  if (!result.ok) throw Error(JSON.stringify(result.issues));
  expect(await review(source, launch, 0)).toEqual(result);
  expect(new Set(result.candidates.map((c) => c.digest)).size).toBe(2);
  expect(result.candidates[0]!.score.outputs.map((o) => o.status)).toEqual([
    "generated",
    "unavailable",
  ]);
  expect(source.elements).toEqual([]);
  expect(result.missing).toEqual(launch.roles);
  expect(result.recommendation).toBe("rise");
  expect(briefSchema.safeParse({ ...launch, maxRevisions: 3 }).success).toBe(false);
  await expect(review(source, launch, 0, AbortSignal.abort())).rejects.toThrow();
});
it("compares failed mobile frames with the fit and preserves copy", async () => {
  const original = {
    ...source,
    elements: [
      {
        type: "text" as const,
        id: "cta",
        name: "CTA",
        content: "Try now",
        style: { color: "#222222" },
        frame: { x: 330, y: 700, width: 120, height: 60 },
      },
    ],
  };
  const result = await review(original, launch, 0);
  if (!result.ok) throw Error(JSON.stringify(result.issues));
  for (const c of result.candidates) {
    expect(c.history[0]!.score.observations[0]?.code).toBe("CLIP");
    expect(c.history.length).toBe(2);
    expect(c.score.failures).toBe(0);
    expect(c.project.elements[0]).toMatchObject({
      content: "Try now",
      style: { color: "#222222" },
      frame: { x: 255 },
    });
  }
  expect(original.elements[0]!.frame.x).toBe(330);
});

it("keeps unsafe or unsupported delivery separate from a valid candidate", async () => {
  const result = await review(
    source,
    { ...launch, maxVariants: 1, maxRevisions: 0, outputs: ["mp4", "gif", "unknown"] },
    4,
  );
  if (!result.ok) throw Error("Unexpected planner failure");
  expect(result.candidates).toHaveLength(1);
  expect(result.candidates[0]?.score.outputs.every((o) => o.status === "unavailable")).toBe(true);
  expect(result.candidates[0]?.history).toHaveLength(1);
  expect(result.revision).toBe(4);
});
