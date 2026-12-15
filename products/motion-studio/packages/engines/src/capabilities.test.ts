import { expect, it } from "vitest";
import { loadProject, type Trigger } from "@motion-studio/core";
import { SAMPLE_PROJECTS } from "@motion-studio/fixtures";
import { checkCompatibility, WAAPI_ENGINE } from "./index";

it("checks scroll and pin independently of ordinary interaction support", () => {
  const result = loadProject(SAMPLE_PROJECTS["scroll-story"]);
  if (!result.ok) throw result.error;
  expect(
    checkCompatibility(result.project, {
      ...WAAPI_ENGINE,
      capabilities: { ...WAAPI_ENGINE.capabilities, scroll: "none" },
    }),
  ).toMatchObject([{ feature: "scroll", support: "none" }]);
});

it("distinguishes all six trigger kinds and identifies the timeline", () => {
  const result = loadProject(SAMPLE_PROJECTS["hero-entrance"]);
  if (!result.ok) throw result.error;
  const engine = {
    ...WAAPI_ENGINE,
    capabilities: { ...WAAPI_ENGINE.capabilities, triggers: "none", scroll: "none" } as const,
  };
  const target = result.project.elements[0]!.id;
  const triggers: Trigger[] = [
    { type: "load" },
    { type: "hover", target },
    { type: "click", target, action: "toggle" },
    { type: "view", target, inset: 0.2, once: false },
    { type: "scroll", target, start: [0, 1], end: [1, 0] },
    { type: "pin", length: 2 },
  ];
  for (const trigger of triggers) {
    const project = {
      ...result.project,
      timelines: [{ ...result.project.timelines[0]!, id: "example", trigger }],
    };
    const issues = checkCompatibility(project, engine);
    if (trigger.type === "load") expect(issues).toEqual([]);
    else
      expect(issues).toMatchObject([
        {
          timelineId: "example",
          feature: ["pin", "scroll"].includes(trigger.type) ? "scroll" : "triggers",
        },
      ]);
  }
});
