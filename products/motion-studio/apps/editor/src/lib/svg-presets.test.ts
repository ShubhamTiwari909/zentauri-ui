// @vitest-environment jsdom
import { loadProject, ProjectSchema, type Project } from "@motion-studio/core";
import { pricingCard, scrollStory } from "@motion-studio/fixtures";
import { produce } from "immer";
import { describe, expect, it } from "vitest";
import { addSvgElements } from "../state/edits";
import { applyPreset, PRESETS } from "./presets";
import { readSvg } from "./svg-import";

function load(input: unknown): Project {
  const result = loadProject(input);
  if (!result.ok) throw result.error;
  return result.project;
}

const valid = (project: Project) => {
  const parsed = ProjectSchema.safeParse(project);
  if (!parsed.success) throw new Error(JSON.stringify(parsed.error.issues, null, 2));
  return project;
};

const preset = (id: string) => PRESETS.find((candidate) => candidate.id === id)!;

describe("SVG import", () => {
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#2A52BE" stroke-width="2" stroke-linecap="round">
    <title>Icon</title>
    <circle cx="12" cy="12" r="10" />
    <polyline points="8 12 11 15 16 9" />
    <rect x="2" y="2" width="4" height="4" fill="rgb(255, 106, 61)" stroke="none" />
    <defs><path d="M0 0 L 1 1" /></defs>
    <g transform="translate(2 2)"><line x1="0" y1="0" x2="4" y2="4" /></g>
  </svg>`;

  it("turns every drawable shape into path data with its look", () => {
    const svg = readSvg(icon);
    expect(svg.viewBox).toEqual([0, 0, 24, 24]);
    expect(svg.shapes.map((shape) => shape.d)).toEqual([
      "M 2 12 A 10 10 0 1 0 22 12 A 10 10 0 1 0 2 12 Z",
      "M 8 12 L 11 15 L 16 9",
      "M 2 2 H 6 V 6 H 2 Z",
      "M 0 0 L 4 4",
    ]);
    expect(svg.shapes[0]).toMatchObject({
      stroke: "#2a52be",
      strokeWidth: 2,
      strokeLinecap: "round",
    });
    // Filled, no stroke: as SVG draws it.
    expect(svg.shapes[2]).toMatchObject({ fill: "#ff6a3d", strokeWidth: 0 });
    // The line inside a transform comes in without it, and the import says so.
    expect(svg.transformed).toBe(1);
  });

  it("refuses files that aren't SVG or have nothing to draw", () => {
    expect(() => readSvg("<html></html>")).toThrow("isn't an SVG file");
    expect(() => readSvg('<svg xmlns="http://www.w3.org/2000/svg"><defs/></svg>')).toThrow(
      "has no shapes to draw",
    );
  });

  it("keeps SVG geometry and title text while ignoring foreign and non-drawing elements", () => {
    const svg = readSvg(`<s:svg xmlns:s="http://www.w3.org/2000/svg" viewBox="0 0 12 12">
      <s:g style="fill: #123456">
        <s:path d="M 0 0 L 1 1"><s:title>Mark &amp; &lt;label&gt;</s:title></s:path>
      </s:g>
      <s:script><s:path d="M 1 1 L 2 2" /></s:script>
      <s:foreignObject><s:rect width="4" height="4" /></s:foreignObject>
    </s:svg>`);
    expect(svg.shapes).toEqual([
      { name: "Mark & <label>", d: "M 0 0 L 1 1", fill: "#123456", strokeWidth: 0 },
    ]);
    expect(() => readSvg("<svg><path></svg>")).toThrow("isn't an SVG file");
  });

  it("adds one path, or a group of paths sharing the viewBox", () => {
    const project = load(pricingCard);
    const svg = readSvg(icon);
    const group = addSvgElements(project, { name: "Icon", ...svg });
    const next = valid(produce(project, group.recipe));
    const added = next.elements.filter((element) => element.parentId === group.id);
    expect(added).toHaveLength(4);
    expect(added.every((element) => element.type === "path")).toBe(true);
    // Centred and scaled to fit 60% of the artboard, keeping the square.
    expect(next.elements.find((element) => element.id === group.id)!.frame).toEqual({
      x: 450,
      y: 180,
      width: 540,
      height: 540,
    });

    const single = addSvgElements(project, {
      name: "Ring",
      ...svg,
      shapes: svg.shapes.slice(0, 1),
    });
    const one = valid(produce(project, single.recipe));
    expect(one.elements.find((element) => element.id === single.id)!.name).toBe("Ring");
  });
});

describe("presets", () => {
  it("start at the playhead and end where the layer sits", () => {
    const project = load(pricingCard);
    const result = applyPreset(project, preset("slide-up"), "title", 500, "intro");
    if ("error" in result) throw new Error(result.error);
    const next = valid(produce(project, result.recipe));
    const y = next.timelines[0]!.tracks.find((t) => t.target === "title" && t.property === "y")!;
    expect(y.keyframes.map((key) => [key.t, key.v])).toEqual([
      [500, 40],
      [1200, 0],
    ]);
    expect(y.keyframes[0]!.ease).toMatchObject({ type: "spring" });
  });

  it("make their own timeline for interactions", () => {
    const project = load(pricingCard);
    const result = applyPreset(project, preset("press-on-click"), "title", 900, "intro");
    if ("error" in result) throw new Error(result.error);
    const next = valid(produce(project, result.recipe));
    const made = next.timelines.find((timeline) => timeline.id === result.timelineId)!;
    expect(made.trigger).toEqual({ type: "click", target: "title", action: "toggle" });
    expect(made.tracks[0]!.keyframes[0]!.t).toBe(0);
  });

  it("stagger a group's layers in", () => {
    const project = load(pricingCard);
    // The Choose plan button's layers animate nothing yet.
    const result = applyPreset(project, preset("stagger-in"), "button", 0, "intro");
    if ("error" in result) throw new Error(result.error);
    const next = valid(produce(project, result.recipe));
    expect(
      next.timelines[0]!.tracks.filter((t) => t.target === "button").map((t) => t.stagger),
    ).toEqual([
      { each: 80, from: "first" },
      { each: 80, from: "first" },
    ]);
  });

  it("draw a path on, and only a path", () => {
    const project = load(scrollStory);
    expect(
      preset("draw-on").fits(
        project.elements.find((e) => e.id === "chart")!,
        project,
      ),
    ).toBe(true);
    expect(
      preset("draw-on").fits(
        project.elements.find((e) => e.id === "badge")!,
        project,
      ),
    ).toBe(false);
  });

  it("are refused, with the reason, when another timeline owns a property", () => {
    const project = load(pricingCard);
    // The plan card's y plays on load; a hover lift would animate it too.
    const result = applyPreset(project, preset("lift-on-hover"), "plan", 0, "intro");
    expect("error" in result && result.error).toMatch(
      /Lift on hover can't be applied here: .*already animated/,
    );
  });
});
