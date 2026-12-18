import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ProjectSchema, SCHEMA_VERSION } from "@motion-studio/core";
import { contentTypeFor, renderScene } from "./index";

describe("contentTypeFor", () => {
  it("serves every kind of file an export contains", () => {
    expect(contentTypeFor("index.html")).toBe("text/html");
    expect(contentTypeFor("styles.css")).toBe("text/css");
    expect(contentTypeFor("animation.js")).toBe("text/javascript");
    // animation.js imports this when any layer has a native behavior.
    expect(contentTypeFor("behavior.js")).toBe("text/javascript");
  });

  it("refuses what an export never contains", () => {
    expect(contentTypeFor("")).toBeUndefined();
    expect(contentTypeFor("package.json")).toBeUndefined();
    expect(contentTypeFor("README.md")).toBeUndefined();
    expect(contentTypeFor("script.js.map")).toBeUndefined();
  });
});

// A behavior makes the export import behavior.js. Before the harness served that file, the
// generated page started no animation and every comparison reported drift.
describe.runIf(process.env.MOTION_STUDIO_INSPECT === "1")("artifact comparison", () => {
  it("passes for a project whose layer has a native behavior", async () => {
    const project = ProjectSchema.parse({
      schemaVersion: SCHEMA_VERSION,
      project: { name: "Behavior", width: 800, height: 450 },
      elements: [
        {
          id: "cta",
          name: "CTA",
          type: "rect",
          frame: { x: 100, y: 100, width: 200, height: 60 },
          style: { backgroundColor: "#2046d9" },
          behavior: { version: 1, preset: "magnetic" },
        },
      ],
      timelines: [
        {
          id: "intro",
          name: "Intro",
          trigger: { type: "load" },
          tracks: [
            {
              id: "cta-opacity",
              target: "cta",
              property: "opacity",
              keyframes: [
                { t: 1000, v: 0 },
                { t: 1500, v: 1 },
              ],
            },
          ],
        },
      ],
    });
    const cwd = await mkdtemp(join(tmpdir(), "motion-visual-"));
    try {
      const result = await renderScene({
        request: {
          version: 1,
          projectId: "behavior",
          revision: 0,
          source: "artifact",
          mode: "sheet",
          timesMs: [0, 1500],
          widths: [800],
        },
        project,
        cwd,
      });
      expect(result, JSON.stringify(result).slice(0, 600)).toMatchObject({ status: "passed" });
    } finally {
      await rm(cwd, { recursive: true, force: true });
    }
  }, 40_000);

  it("leaves out per-layer boxes and routine warnings in summary detail", async () => {
    const project = ProjectSchema.parse({
      schemaVersion: SCHEMA_VERSION,
      project: { name: "Summary", width: 800, height: 450 },
      elements: [
        {
          id: "back",
          name: "Back",
          type: "rect",
          frame: { x: 0, y: 0, width: 800, height: 450 },
          style: { backgroundColor: "#ffffff" },
        },
        {
          id: "card",
          name: "Card",
          type: "rect",
          frame: { x: 100, y: 100, width: 200, height: 100 },
          style: { backgroundColor: "#2046d9" },
        },
      ],
      timelines: [],
    });
    const cwd = await mkdtemp(join(tmpdir(), "motion-visual-"));
    const request = {
      version: 1 as const,
      projectId: "summary",
      revision: 0,
      source: "reference" as const,
      mode: "frame" as const,
      widths: [800],
    };
    try {
      const full = await renderScene({ request, project, cwd });
      const brief = await renderScene({ request: { ...request, detail: "summary" }, project, cwd });
      if (!("frames" in full) || !("frames" in brief)) throw Error("Expected rendered frames");
      expect(full.frames[0]).toHaveProperty("layers");
      expect(brief.frames[0]).not.toHaveProperty("layers");
      expect(brief.frames[0]).toMatchObject({
        layerCount: 2,
        issueCounts: { overlap: 1 },
        issues: [],
      });
      expect(JSON.stringify(brief).length).toBeLessThan(JSON.stringify(full).length);
    } finally {
      await rm(cwd, { recursive: true, force: true });
    }
  }, 40_000);
});
