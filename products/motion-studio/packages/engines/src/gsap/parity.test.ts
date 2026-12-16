// @vitest-environment jsdom
import {
  EFFECT_VARS,
  FILTER_VARS,
  staggerChildren,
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
import { gsap } from "gsap";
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
import { createGsapPlayer } from "./player";

/** What GSAP reports for each schema property. */
const READ_AS: Record<AnimatableProperty, string> = {
  x: "x",
  y: "y",
  rotate: "rotation",
  scale: "scaleX",
  opacity: "opacity",
  backgroundColor: "backgroundColor",
  draw: "--ms-draw",
  shape: "d",
  ...EFFECT_VARS,
  ...FILTER_VARS,
  along: "--ms-along",
};

function parseCssColor(value: string): readonly number[] {
  if (value.startsWith("#")) return parseHex(value);
  const channels = value.match(/[\d.]+/g)?.map(Number) ?? [];
  const [r = 0, g = 0, b = 0, a = 1] = channels;
  return [r, g, b, a * 255];
}

function mount(project: Project) {
  document.body.innerHTML = "";
  const nodes = new Map<string, HTMLElement>();
  for (const element of project.elements) {
    const node = document.createElement("div");
    node.dataset.msId = element.id;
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

describe("GSAP parity with the reference engine", () => {
  for (const [name, input] of Object.entries(PROJECTS)) {
    it(`${name}: every track matches at 61 sample times`, () => {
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
        const player = createGsapPlayer({
          project,
          resolveTarget: (id) => nodes.get(id) ?? null,
          timelineId: active,
        });
        const duration = playbackDuration(project, active);

        for (let i = 0; i <= 60; i++) {
          const t = (duration * i) / 60;
          player.seek(t);
          for (const [id, values] of sampleProject(project, t, { active })) {
            const node = nodes.get(id)!;
            for (const [property, expected] of Object.entries(values) as [
              AnimatableProperty,
              number | string,
            ][]) {
              const actual = gsap.getProperty(node, READ_AS[property]);
              const where = `${active ?? "load"}: ${id} ${property} at ${t.toFixed(1)} ms`;
              if (property === "shape") {
                const got = pathTemplate(
                  nodes.get(id)!.querySelector("path")?.getAttribute("d") ?? "",
                ).numbers;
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
                const want = parseHex(expected);
                const got = parseCssColor(String(actual));
                want.forEach((channel, c) =>
                  expect(Math.abs(got[c]! - channel), `${where} channel ${c}`).toBeLessThanOrEqual(
                    TOLERANCE.backgroundColor,
                  ),
                );
              } else {
                expect(Math.abs(Number(actual) - expected), where).toBeLessThanOrEqual(
                  TOLERANCE[property],
                );
              }
            }
          }
        }
        player.destroy();
      }
    });
  }
});

describe("GSAP player contract", () => {
  const loaded = loadProject(SAMPLE_PROJECTS["hero-entrance"]);
  if (!loaded.ok) throw loaded.error;
  const project = loaded.project;

  it("reports the reference duration and clamps seeks", () => {
    const nodes = mount(project);
    const player = createGsapPlayer({ project, resolveTarget: (id) => nodes.get(id) ?? null });
    expect(player.duration).toBe(1600);
    player.seek(99999);
    expect(player.time).toBe(1600);
    player.seek(-5);
    expect(player.time).toBe(0);
    player.destroy();
  });

  it("removes the styles it wrote when destroyed", () => {
    const nodes = mount(project);
    const headline = nodes.get("headline")!;
    const player = createGsapPlayer({ project, resolveTarget: (id) => nodes.get(id) ?? null });
    player.seek(500);
    expect(headline.style.opacity).not.toBe("");
    player.destroy();
    expect(headline.style.opacity).toBe("");
    expect(headline.style.transform).toBe("");
  });
});
