import { expect, it } from "vitest";
import { ProjectSchema } from "@motion-studio/core";
import { EXPORT_TARGETS, analyzeExport, exportProject, createDelivery, targetId } from "../index";
import card from "../../../../examples/depth/card-flip.motionstudio.json" with { type: "json" };
it("refuses unverified adapters, bindings and unsafe camera values", async () => {
  const project = ProjectSchema.parse(card);
  for (const target of EXPORT_TARGETS) {
    if (targetId(target) === "vanilla-css-waapi-js") {
      expect(analyzeExport(project, target).decision).toBe("allow");
      await expect(createDelivery(project, target, "binding")).rejects.toThrow(/camera/);
      expect(analyzeExport(project, target, { noScript: true }).decision).toBe("block");
    } else expect(() => exportProject(project, target)).toThrow(/Depth requires/);
  }
  project.depth!.camera.perspectivePx = 0;
  expect(() => exportProject(project)).toThrow();
});
