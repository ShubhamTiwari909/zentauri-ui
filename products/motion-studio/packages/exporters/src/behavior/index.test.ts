import { expect, it } from "vitest";
import { ProjectSchema } from "@motion-studio/core";
import { analyzeExport, exportProject, EXPORT_TARGETS, targetId } from "../index";
import sample from "../../../../examples/controls.motionstudio.json" with { type: "json" };

it("only emits verified native targets and respects script-free constraints", () => {
  const project = ProjectSchema.parse(sample);
  for (const target of EXPORT_TARGETS) {
    const supported = ["vanilla-css-waapi-js", "react-css-waapi-ts"].includes(targetId(target));
    expect(analyzeExport(project, target).decision).toBe(supported ? "allow" : "block");
    expect(analyzeExport(project, target, { noScript: true }).decision).toBe("block");
    if (!supported) expect(() => exportProject(project, target)).toThrow(/Native control/);
  }
});
it("keeps the static layer when a behavior is removed", () => {
  const project = ProjectSchema.parse(sample);
  for (const el of project.elements) delete el.behavior;
  const bundle = exportProject(project, {
    framework: "vanilla",
    styling: "css",
    language: "js",
    engine: "keyframes",
  });
  expect(bundle.files.find((f) => f.path === "index.html")!.contents).toContain("Reserve a seat");
  expect(bundle.files.some((f) => f.path === "behavior.js")).toBe(false);
});
