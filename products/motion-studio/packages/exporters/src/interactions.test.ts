import { loadProject, springPosition, type Project } from "@motion-studio/core";
import { SAMPLE_PROJECTS } from "@motion-studio/fixtures";
import { describe, expect, it } from "vitest";
import { exportProject, type ExportBundle, type ExportOptions } from "./index";
import { springHelperLines, timelineNames } from "./interactions";

function load(id: keyof typeof SAMPLE_PROJECTS = "pricing-card"): Project {
  const result = loadProject(SAMPLE_PROJECTS[id]);
  if (!result.ok) throw result.error;
  return result.project;
}

const target = (options: Partial<ExportOptions>): ExportOptions => ({
  framework: "vanilla",
  styling: "css",
  engine: "gsap",
  language: "js",
  ...options,
});

const read = (bundle: ExportBundle, path: string) =>
  bundle.files.find((file) => file.path === path)!.contents;
const main = (bundle: ExportBundle) => read(bundle, bundle.main);

describe("the exported spring", () => {
  it("is the reference spring, to the last bit", () => {
    const source = springHelperLines(false).join("\n");
    const spring = new Function(`${source}\nreturn spring;`)() as (
      ...args: number[]
    ) => (p: number) => number;
    for (const params of [
      { stiffness: 170, damping: 26, mass: 1 },
      { stiffness: 400, damping: 8, mass: 1 },
      { stiffness: 100, damping: 40, mass: 4 },
      { stiffness: 80, damping: 40, mass: 2 },
    ]) {
      const ease = spring(params.stiffness, params.damping, params.mass, 0.8);
      for (let i = 1; i < 20; i++) {
        expect(ease(i / 20)).toBe(springPosition(params, (i / 20) * 0.8));
      }
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
    }
  });

  it("is written only when a project uses one", () => {
    expect(main(exportProject(load(), target({})))).toContain("function spring(");
    expect(main(exportProject(load("hero-entrance"), target({})))).not.toContain(
      "function spring(",
    );
    expect(main(exportProject(load(), target({ engine: "motion" })))).toContain(
      "ease: spring(170, 18, 1, 0.9)",
    );
  });
});

describe("stagger", () => {
  it("uses GSAP's stagger from the first or last child, and writes the middle out", () => {
    const project = load();
    const features = project.timelines[0]!.tracks.find((t) => t.id === "features-opacity")!;
    expect(main(exportProject(project, target({})))).toContain("stagger: 0.09");
    features.stagger = { each: 90, from: "last" };
    expect(main(exportProject(project, target({})))).toContain(
      'stagger: { each: 0.09, from: "end" }',
    );
    features.stagger = { each: 90, from: "center" };
    expect(main(exportProject(project, target({ language: "ts" })))).toContain(
      "stagger: (i: number) => 0.09 * Math.abs(i - 1)",
    );
  });

  it("uses Motion's stagger(), which shares our rule", () => {
    const project = load();
    const features = project.timelines[0]!.tracks.find((t) => t.id === "features-opacity")!;
    features.stagger = { each: 90, from: "center" };
    const code = main(exportProject(project, target({ engine: "motion" })));
    expect(code).toContain('import { animate, stagger } from "motion";');
    expect(code).toContain('delay: stagger(0.09, { from: "center" })');
    expect(code).toContain('kids("features")');
  });

  it("starts each child at its first keyframe in CSS", () => {
    const css = read(exportProject(load(), target({ engine: "motion" })), "styles.css");
    expect(css).toMatch(
      /\.ms-pricing-card__feature-motion \{\n {2}opacity: 0;\n {2}transform: translate\(-16px, 0\);\n\}/,
    );
  });
});

describe("hover and click timelines", () => {
  it("names each timeline after itself, never clashing with the module's own names", () => {
    const names = timelineNames([
      { id: "a", name: "Lift card" },
      { id: "b", name: "timeline" },
      { id: "c", name: "Lift card" },
      { id: "d", name: "3D flip" },
    ]);
    expect([...names.values()]).toEqual([
      "liftCard",
      "timeline2",
      "liftCard2",
      "interaction3dFlip",
    ]);
  });

  it("wires hover to play and reverse, and click to toggle, with one cleanup", () => {
    const code = main(exportProject(load(), target({})));
    expect(code).toContain('on("plan", "pointerenter", () => forward(lift));');
    expect(code).toContain('on("plan", "pointerleave", () => back(lift));');
    expect(code).toContain('onPress("button", () => toggle(choose));');
    expect(code).toContain("listeners.abort();");
    expect(code).not.toContain("replay");
  });

  it("restarts on every click when the trigger says so", () => {
    const project = load();
    project.timelines[2]!.trigger = { type: "click", target: "button", action: "restart" };
    const code = main(exportProject(project, target({ engine: "motion" })));
    expect(code).toContain('onPress("button", () => replay(choose));');
    expect(code).not.toContain("const toggle");
  });

  it("makes a click target a button people can reach and press", () => {
    const html = read(exportProject(load(), target({})), "index.html");
    expect(html).toContain(
      '<div class="ms-pricing-card__button" data-ms-id="button" role="button" tabindex="0" aria-label="Choose plan">',
    );
    const css = read(exportProject(load(), target({})), "styles.css");
    expect(css).toMatch(/\.ms-pricing-card__button \{[^}]*cursor: pointer;/);
    const jsx = main(exportProject(load(), target({ framework: "react", styling: "tailwind" })));
    expect(jsx).toMatch(
      /className="[^"]*cursor-pointer" data-ms-id="button" role="button" tabIndex=\{0\}/,
    );
  });

  it("cleans up listeners in React components", () => {
    const gsap = main(exportProject(load(), target({ framework: "react" })));
    expect(gsap).toContain("return () => listeners.abort();");
    const motion = main(exportProject(load(), target({ framework: "react", engine: "motion" })));
    expect(motion).toContain("choose.stop();");
  });

  it("leaves projects without interactions as they were", () => {
    const code = main(exportProject(load("hero-entrance"), target({})));
    expect(code).not.toContain("AbortController");
    expect(code).toContain("/** Stop the animation and remove every style it set. */");
  });
});
