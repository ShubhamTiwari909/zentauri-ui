import { loadProject, SCHEMA_VERSION } from "@motion-studio/core";
import { bindingFiles } from "../bindings";
import { effectsScene, SAMPLE_PROJECTS } from "@motion-studio/fixtures";
import { describe, expect, it } from "vitest";
import {
  analyzeExport,
  exportProject,
  EXPORT_TARGETS,
  targetId,
  DEFAULT_EXPORT_OPTIONS,
} from "../index";
import { ENGINES } from "../targets";

function sample(id: keyof typeof SAMPLE_PROJECTS) {
  const result = loadProject(SAMPLE_PROJECTS[id]);
  if (!result.ok) throw result.error;
  return result.project;
}
const hero = sample("hero-entrance");
const scroll = sample("scroll-story");
const css = { ...DEFAULT_EXPORT_OPTIONS, engine: "keyframes" as const };
describe("export analysis", () => {
  it("matches install metadata across all supported targets", () => {
    expect(new Set(EXPORT_TARGETS.map(targetId)).size).toBe(96);
    for (const options of EXPORT_TARGETS) {
      const report = analyzeExport(hero, options);
      expect(report).toMatchObject({
        targetId: targetId(options),
        decision: "allow",
        install: exportProject(hero, options).install,
      });
      expect(report.requiresScript).toBe(
        options.engine !== "keyframes" || !["vanilla", "astro"].includes(options.framework),
      );
    }
  });
  it("rejects unsupported framework and styling combinations", () => {
    expect(() => analyzeExport(hero, { ...css, styling: "modules" })).toThrow(
      /Invalid export target/,
    );
  });
  it("distinguishes helper scripts, host scripts and CSS-only playback", () => {
    const policy = { noScript: true };
    expect(analyzeExport(hero, css, policy).decision).toBe("allow");
    expect(analyzeExport(scroll, css, policy)).toMatchObject({
      decision: "block",
      issues: [{ code: "SCRIPT_REQUIRED" }],
    });
    expect(() => exportProject(scroll, css, policy)).toThrow(/JavaScript/);
    expect(analyzeExport(hero, { ...css, framework: "react" }, policy).decision).toBe("block");
  });
  it("filters hidden triggers before deciding whether JS is needed", () => {
    const project = structuredClone(hero);
    const element = project.elements[0]!;
    element.hidden = true;
    project.timelines.push({
      id: "hidden-trigger",
      name: "Hidden",
      tracks: [],
      markers: [],
      trigger: { type: "hover", target: element.id },
    });
    expect(analyzeExport(project, css, { noScript: true })).toMatchObject({
      decision: "allow",
      omittedIds: expect.arrayContaining([element.id, "hidden-trigger"]),
    });
  });
  it("requires explicit review and never overrides a block", () => {
    const caps = ENGINES.keyframes.info.capabilities;
    const previous = caps.keyframes;
    try {
      caps.keyframes = "approximated";
      expect(analyzeExport(hero, css).decision).toBe("review");
      expect(() => exportProject(hero, css)).toThrow(/approximates/);
      expect(exportProject(hero, css, { acceptApproximation: true }).issues).toHaveLength(1);
      caps.keyframes = "none";
      expect(() => exportProject(hero, css, { acceptApproximation: true })).toThrow(/blocked/);
    } finally {
      caps.keyframes = previous;
    }
  });
});

it("preserves effects in standalone output and rejects bindings and repeats", () => {
  const project = effectsScene();
  for (const options of EXPORT_TARGETS) {
    expect(analyzeExport(project, options).decision).toBe("allow");
    const files = exportProject(project, options)
      .files.map((f) => f.contents)
      .join("\n");
    for (const channel of [
      "--ms-radius",
      "--ms-stroke-width",
      "--ms-polygon",
      "--ms-gradient",
      "--ms-shadow",
      "--ms-contrast",
    ])
      expect(files).toContain(channel);
  }
  expect(() => bindingFiles(project, "vanilla-css-waapi-js")).toThrow(/maskRadius.*standalone/);
  project.timelines[0]!.playback = { plays: 2, direction: "normal", gapMs: 0 };
  for (const target of EXPORT_TARGETS)
    expect(analyzeExport(project, target).decision).toBe("block");
});

describe("drawn paths", () => {
  const drawn = (viewBox: [number, number, number, number], d: string) => {
    const result = loadProject({
      schemaVersion: SCHEMA_VERSION,
      project: { name: "Underline", width: 400, height: 200 },
      elements: [
        {
          id: "line",
          name: "Line",
          type: "path",
          frame: { x: 40, y: 40, width: 260, height: 8 },
          d,
          viewBox,
          style: { stroke: "#2046d9", strokeWidth: 6, strokeLinecap: "round" },
        },
      ],
      timelines: [
        {
          id: "intro",
          name: "Intro",
          trigger: { type: "load" },
          tracks: [
            {
              id: "line-draw",
              target: "line",
              property: "draw",
              keyframes: [
                { t: 0, v: 0 },
                { t: 700, v: 1 },
              ],
            },
          ],
        },
      ],
    });
    if (!result.ok) throw result.error;
    return result.project;
  };

  it("asks for a matching viewBox when the frame stretches a drawn path", () => {
    const report = analyzeExport(drawn([0, 0, 100, 8], "M0 4 H100"), DEFAULT_EXPORT_OPTIONS);
    expect(report.decision).toBe("review");
    expect(report.issues).toMatchObject([
      {
        code: "APPROXIMATED_FEATURE",
        severity: "warning",
        elementId: "line",
        suggestion: expect.stringContaining("[0, 0, 260, 8]"),
      },
    ]);
  });

  it("allows a drawn path whose viewBox matches its frame", () => {
    const report = analyzeExport(drawn([0, 0, 260, 8], "M0 4 H260"), DEFAULT_EXPORT_OPTIONS);
    expect(report).toMatchObject({ decision: "allow", issues: [] });
  });
});
