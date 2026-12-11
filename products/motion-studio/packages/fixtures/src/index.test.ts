import { loadProject } from "@motion-studio/core";
import { describe, expect, it } from "vitest";
import { SAMPLE_PROJECTS, TOUR_PROJECTS } from "./index";

describe("sample projects", () => {
  for (const [id, project] of Object.entries({ ...SAMPLE_PROJECTS, ...TOUR_PROJECTS })) {
    it(`${id} loads against the current schema`, () => {
      const result = loadProject(project);
      if (!result.ok)
        throw new Error(`${result.error.message}\n${JSON.stringify(result.error.issues, null, 2)}`);
      expect(result.project.project.name.length).toBeGreaterThan(0);
    });
  }
});
