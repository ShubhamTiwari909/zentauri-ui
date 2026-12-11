import { loadProject, PRESET_CURVES, type ProjectInput } from "@motion-studio/core";
import { SAMPLE_PROJECTS } from "@motion-studio/fixtures";
import { describe, expect, it } from "vitest";
import { planWaapi, waapiEasing } from "./plan";

/** The Web Animations plan (ADR 0022). Parity is in parity.browser.test.ts, in Chromium. */

const load = (input: ProjectInput) => {
  const result = loadProject(input);
  if (!result.ok) throw result.error;
  return result.project;
};

describe("Web Animations easing", () => {
  it("writes presets and curves as cubic-bezier(), and nothing for linear", () => {
    expect(waapiEasing(undefined, 500)).toBe("linear");
    expect(waapiEasing("linear", 500)).toBe("linear");
    expect(waapiEasing("easeOut", 500)).toBe(`cubic-bezier(${PRESET_CURVES.easeOut.join(", ")})`);
    expect(waapiEasing([0.16, 1, 0.3, 1], 500)).toBe("cubic-bezier(0.16, 1, 0.3, 1)");
  });

  it("samples a spring into linear(), more finely the longer it runs", () => {
    const spring = { type: "spring", stiffness: 300, damping: 12, mass: 1 } as const;
    const points = (ms: number) => waapiEasing(spring, ms).slice(7, -1).split(", ").map(Number);
    expect(points(200)).toHaveLength(33);
    expect(points(1000)).toHaveLength(126);
    expect(points(1000)[0]).toBe(0);
    expect(points(1000).at(-1)).toBe(1);
    // A bouncy spring overshoots its target.
    expect(Math.max(...points(1000))).toBeGreaterThan(1);
  });
});

describe("the Web Animations plan", () => {
  it("adds X and Y translations together, and pads every animation to its timeline", () => {
    const plan = planWaapi(load(SAMPLE_PROJECTS["hero-entrance"]));
    const translate = plan.load.animations.filter((a) => a.property === "translate");
    expect(translate.length).toBeGreaterThan(0);
    for (const animation of translate) expect(animation.composite).toBe("add");
    for (const animation of plan.load.animations) {
      expect(animation.delay + animation.duration).toBeLessThanOrEqual(plan.load.duration);
      expect(animation.keyframes[0]!.offset).toBe(0);
      expect(animation.keyframes.at(-1)!.offset).toBe(1);
    }
  });

  it("spreads a stagger as one animation per child, each delayed in turn", () => {
    const plan = planWaapi(load(SAMPLE_PROJECTS["pricing-card"]));
    const features = plan.load.animations.filter((a) => a.target.startsWith("feature-"));
    const delays = [...new Set(features.map((a) => a.delay))].sort((a, b) => a - b);
    expect(delays).toEqual([0, 90, 180]);
  });

  it("animates a morphing path's d property, and plans each interaction on its own", () => {
    const shift = planWaapi(load(SAMPLE_PROJECTS["shape-shift"]));
    const all = [shift.load, ...shift.interactions].flatMap((t) => t.animations);
    const shape = all.find((a) => a.property === "d")!;
    expect(shape.path).toBe(true);
    expect(String(shape.keyframes[0]!.value)).toMatch(/^path\("M/);
    const card = planWaapi(load(SAMPLE_PROJECTS["pricing-card"]));
    expect(card.interactions.map((t) => t.trigger.type)).toEqual(["hover", "click"]);
  });
});
