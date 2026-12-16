// @vitest-environment jsdom
import {
  EFFECT_VARS,
  isEffect,
  FILTER_VARS,
  staggerChildren,
  PROPERTIES,
  loadProject,
  resolveForPlayback,
  parseHex,
  pathTemplate,
  playbackDuration,
  sampleProject,
  type AnimatableProperty,
  type Project,
} from "@motion-studio/core";
import { SAMPLE_PROJECTS, TOUR_PROJECTS } from "@motion-studio/fixtures";
import { describe, expect, it } from "vitest";
import {
  COVERAGE_PROJECT,
  randomCurveProject,
  TOLERANCE,
  V3_PROJECT,
  V4_PROJECT,
  FILTERS_PROJECT,
  MORPH_PIN_PROJECT,
  SPLIT_TEXT_PROJECT,
  FOLLOW_PATH_PROJECT,
  V5_PROJECT,
} from "../parity-fixtures";
import { parseColor } from "./plan";
import { createMotionPlayer } from "./player";

/** Motion renders on its frame loop; wait one frame after a seek before reading styles. */
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 20));

function readTransform(transform: string, name: string, fallback: number) {
  const match = transform.match(new RegExp(`${name}\\(([-\\d.e]+)`));
  return match ? Number(match[1]) : fallback;
}

function read(node: HTMLElement, property: AnimatableProperty): number | readonly number[] {
  const transform = node.style.transform || "none";
  if (isEffect(property))
    return Number(getComputedStyle(node).getPropertyValue(EFFECT_VARS[property]));
  switch (property) {
    case "x":
      return readTransform(transform, "translateX", 0);
    case "y":
      return readTransform(transform, "translateY", 0);
    case "rotate":
      return readTransform(transform, "rotate", 0);
    case "scale":
      return readTransform(transform, "scale", 1);
    case "opacity":
      return node.style.opacity === "" ? 1 : Number(node.style.opacity);
    case "shape":
      return pathTemplate(node.querySelector("path")?.getAttribute("d") ?? "").numbers;
    case "draw": {
      const value = node.style.getPropertyValue("--ms-draw");
      return value === "" ? 1 : Number(value);
    }
    case "along":
      return 0;
    case "blur":
    case "brightness":
    case "saturate":
    case "grayscale": {
      const value = node.style.getPropertyValue(FILTER_VARS[property]);
      return value === "" ? PROPERTIES[property].default : Number(value);
    }
    case "backgroundColor": {
      const [r, g, b, a] = parseColor(node.style.backgroundColor || "rgba(0, 0, 0, 0)");
      return [r, g, b, a * 255];
    }
  }
}

function mount(project: Project) {
  document.body.innerHTML = "";
  const nodes = new Map<string, HTMLElement>();
  for (const element of project.elements) {
    const node = document.createElement("div");
    // A path layer holds its SVG, as on the canvas and in exports.
    if (element.type === "path") {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", element.d);
      svg.append(path);
      node.append(svg);
    }
    // A split text holds a box per letter or word, as on the canvas and in exports.
    for (const piece of staggerChildren(project, element.id).filter((id) => id.includes("__"))) {
      const span = document.createElement("span");
      span.dataset.msId = piece;
      node.append(span);
      nodes.set(piece, span);
    }
    document.body.append(node);
    nodes.set(element.id, node);
  }
  return nodes;
}

const PROJECTS = {
  ...SAMPLE_PROJECTS,
  ...TOUR_PROJECTS,
  "every property and ease": COVERAGE_PROJECT,
  "static rotation and groups (v3)": V3_PROJECT,
  "springs, stagger and triggers (v4)": V4_PROJECT,
  "paths, scroll and in-view (v5)": V5_PROJECT,
  "morphing and pinning": MORPH_PIN_PROJECT,
  "animated filters (v6)": FILTERS_PROJECT,
  "split text (v6)": SPLIT_TEXT_PROJECT,
  "following a path (v6)": FOLLOW_PATH_PROJECT,
  // Graph-editor curves round-trip: 3 seeds × 12 curves × 2 segments of random cubic-beziers.
  "random curves (seed 1)": randomCurveProject(1),
  "random curves (seed 2)": randomCurveProject(2),
  "random curves (seed 3)": randomCurveProject(3),
};

describe("Motion parity with the reference engine", () => {
  for (const [name, input] of Object.entries(PROJECTS)) {
    it(`${name}: every track matches at 41 sample times`, async () => {
      const loaded = loadProject(input);
      if (!loaded.ok) throw loaded.error;
      // The reference plays the resolved project too: static rotation folded into rotate tracks.
      const project = resolveForPlayback(loaded.project);
      // Each run plays one timeline: the load timelines, then each interaction.
      const runs = [
        undefined,
        ...project.timelines.filter((t) => t.trigger.type !== "load").map((t) => t.id),
      ];
      for (const active of runs) {
        const nodes = mount(project);
        const player = createMotionPlayer({
          project,
          resolveTarget: (id) => nodes.get(id) ?? null,
          timelineId: active,
        });
        const duration = playbackDuration(project, active);

        for (let i = 0; i <= 40; i++) {
          const t = (duration * i) / 40;
          player.seek(t);
          await nextFrame();
          for (const [id, values] of sampleProject(project, t, { active })) {
            for (const [property, expected] of Object.entries(values) as [
              AnimatableProperty,
              number | string,
            ][]) {
              const actual = read(nodes.get(id)!, property);
              const where = `${active ?? "load"}: ${id} ${property} at ${t.toFixed(1)} ms`;
              if (property === "shape") {
                const got = actual as readonly number[];
                const want = pathTemplate(String(expected)).numbers;
                expect(got.length, `${where} points`).toBe(want.length);
                want.forEach((n, k) =>
                  expect(Math.abs(got[k]! - n), `${where} number ${k}`).toBeLessThanOrEqual(
                    TOLERANCE.shape,
                  ),
                );
                continue;
              }
              if (typeof expected === "string") {
                parseHex(expected).forEach((channel, c) =>
                  expect(
                    Math.abs((actual as readonly number[])[c]! - channel),
                    `${where} channel ${c}`,
                  ).toBeLessThanOrEqual(TOLERANCE.backgroundColor),
                );
              } else {
                expect(Math.abs((actual as number) - expected), where).toBeLessThanOrEqual(
                  TOLERANCE[property],
                );
              }
            }
          }
        }
        player.destroy();
      }
    }, 15_000); // One real frame per sample, per timeline: Tour: Triggers has seven.
  }
});

describe("Motion player contract", () => {
  const loaded = loadProject(SAMPLE_PROJECTS["hero-entrance"]);
  if (!loaded.ok) throw loaded.error;
  const project = loaded.project;

  it("reports the reference duration and clamps seeks", () => {
    const nodes = mount(project);
    const player = createMotionPlayer({ project, resolveTarget: (id) => nodes.get(id) ?? null });
    expect(player.duration).toBe(1600);
    player.seek(99999);
    expect(player.time).toBe(1600);
    player.seek(-5);
    expect(player.time).toBe(0);
    player.destroy();
  });

  it("removes the styles it wrote when destroyed", async () => {
    const nodes = mount(project);
    const headline = nodes.get("headline")!;
    const player = createMotionPlayer({ project, resolveTarget: (id) => nodes.get(id) ?? null });
    player.seek(500);
    await nextFrame();
    expect(headline.style.opacity).not.toBe("");
    player.destroy();
    await nextFrame();
    expect(headline.style.opacity).toBe("");
    expect(headline.style.transform).toMatch(/^(|none)$/);
  });
});
