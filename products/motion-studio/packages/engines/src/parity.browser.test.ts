import {
  compileSequence,
  ProjectSchema,
  EFFECT_VARS,
  isEffect,
  FILTER_VARS,
  loadProject,
  parseHex,
  pathTemplate,
  playbackDuration,
  PROPERTIES,
  resolveForPlayback,
  sampleProject,
  staggerChildren,
  type AnimatableProperty,
  type AnimationPlayer,
  type Project,
} from "@motion-studio/core";
import { effectsScene, SAMPLE_PROJECTS, TOUR_PROJECTS } from "@motion-studio/fixtures";
import { describe, expect, it } from "vitest";
import { createGsapPlayer } from "./gsap/player";
import { createMotionPlayer } from "./motion/player";
import { createWaapiPlayer } from "./waapi/player";
import {
  COVERAGE_PROJECT,
  FILTERS_PROJECT,
  FOLLOW_PATH_PROJECT,
  MORPH_PIN_PROJECT,
  randomCurveProject,
  SPLIT_TEXT_PROJECT,
  TOLERANCE,
  V3_PROJECT,
  V4_PROJECT,
  V5_PROJECT,
} from "./parity-fixtures";

/**
 * Engine parity in a real browser (ADR 0020), beside the jsdom parity tests. Each engine plays
 * every project in Chromium and is read back through computed styles, which is how a browser
 * shows it: Motion hands some properties to the browser's own animation engine, which never
 * writes inline styles, and engines still to come (Web Animations, CSS keyframes) write none at
 * all. Transforms are read from the computed matrix, so a rotation is compared a turn at a time.
 */

import launch from "../../fixtures/src/choreography/launch.motionstudio.json" with { type: "json" };
import spec from "../../fixtures/src/choreography/sequence.json" with { type: "json" };
const sequence = compileSequence(ProjectSchema.parse(launch), spec);
if (!sequence.ok) throw Error(sequence.issues[0]!.message);
const PROJECTS = {
  "visual effects": effectsScene(),
  "baked choreography": sequence.project,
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
  "random curves (seed 1)": randomCurveProject(1),
};

const SAMPLES = 30;
const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

/** Every layer as a box, paths holding their SVG and split text its pieces, as exports have them. */
function mount(project: Project) {
  document.body.replaceChildren();
  const nodes = new Map<string, HTMLElement>();
  for (const element of project.elements) {
    const node = document.createElement("div");
    node.dataset.msId = element.id;
    if (element.type === "path") {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", element.d);
      svg.append(path);
      node.append(svg);
    }
    for (const piece of staggerChildren(project, element.id).filter((id) => id.includes("__"))) {
      const span = document.createElement("span");
      // Transforms only apply to boxes, as exports make the pieces.
      span.style.display = "inline-block";
      span.dataset.msId = piece;
      node.append(span);
      nodes.set(piece, span);
    }
    document.body.append(node);
    nodes.set(element.id, node);
  }
  return nodes;
}

/**
 * Translation, uniform scale and rotation, as the browser shows them: from the computed
 * transform ("none", matrix() or matrix3d()), or from the separate translate, rotate and scale
 * properties that the Web Animations engine animates.
 */
function transformOf(node: Element) {
  const style = getComputedStyle(node);
  const own = ["translate", "rotate", "scale"].some(
    (name) => !["none", ""].includes(style.getPropertyValue(name)),
  );
  if (own) {
    const [x = 0, y = 0] = (style.translate.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
    const rotate = style.rotate === "none" ? 0 : Number.parseFloat(style.rotate);
    const scale = style.scale === "none" ? 1 : Number.parseFloat(style.scale);
    return { x, y, scale, rotate };
  }
  const value = style.transform;
  if (value === "none" || value === "") return { x: 0, y: 0, scale: 1, rotate: 0 };
  const m = value.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)!.map(Number);
  const [a, b, x, y] = value.startsWith("matrix3d")
    ? [m[0]!, m[1]!, m[12]!, m[13]!]
    : [m[0]!, m[1]!, m[4]!, m[5]!];
  return { x, y, scale: Math.hypot(a, b), rotate: (Math.atan2(b, a) * 180) / Math.PI };
}

function read(node: HTMLElement, property: AnimatableProperty): number | readonly number[] {
  const style = getComputedStyle(node);
  if (isEffect(property))
    return Number(getComputedStyle(node).getPropertyValue(EFFECT_VARS[property]));
  switch (property) {
    case "x":
    case "y":
    case "rotate":
    case "scale":
      return transformOf(node)[property];
    case "opacity":
      return Number(style.opacity);
    case "shape": {
      // GSAP and Motion set the d attribute; the browser's own animations animate the d property.
      const path = node.querySelector("path");
      const animated = path && path.getAnimations().length > 0;
      const d = animated
        ? getComputedStyle(path)
            .getPropertyValue("d")
            .replace(/^path\("(.*)"\)$/, "$1")
        : (path?.getAttribute("d") ?? "");
      return pathTemplate(d).numbers;
    }
    case "draw": {
      const value = style.getPropertyValue("--ms-draw").trim();
      return value === "" ? 1 : Number(value);
    }
    case "blur":
    case "brightness":
    case "saturate":
    case "grayscale": {
      const value = style.getPropertyValue(FILTER_VARS[property]).trim();
      return value === "" ? PROPERTIES[property].default : Number(value);
    }
    case "backgroundColor": {
      const [r = 0, g = 0, b = 0, a = 1] =
        style.backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
      return [r, g, b, a * 255];
    }
    case "along":
      return 0;
  }
}

/** Degrees apart, a whole turn counting as none. */
const turnApart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

const ENGINES: Record<
  string,
  {
    create: (project: Project, nodes: Map<string, HTMLElement>, active?: string) => AnimationPlayer;
    settle: () => Promise<unknown>;
  }
> = {
  GSAP: {
    create: (project, nodes, active) =>
      createGsapPlayer({
        project,
        resolveTarget: (id) => nodes.get(id) ?? null,
        timelineId: active,
      }),
    // GSAP renders a seek at once.
    settle: async () => {},
  },
  "Web Animations": {
    create: (project, nodes, active) =>
      createWaapiPlayer({
        project,
        resolveTarget: (id) => nodes.get(id) ?? null,
        timelineId: active,
      }),
    // The browser shows a seek at once.
    settle: async () => {},
  },
  Motion: {
    create: (project, nodes, active) =>
      createMotionPlayer({
        project,
        resolveTarget: (id) => nodes.get(id) ?? null,
        timelineId: active,
      }),
    // Motion renders on its next frame.
    settle: frame,
  },
};

for (const [engine, { create, settle }] of Object.entries(ENGINES)) {
  describe(`${engine} parity in a real browser`, () => {
    for (const [name, input] of Object.entries(PROJECTS)) {
      it(`${name}: matches the reference at ${SAMPLES + 1} times`, async () => {
        const loaded = loadProject(input);
        if (!loaded.ok) throw loaded.error;
        const project = resolveForPlayback(loaded.project);
        const runs = [
          undefined,
          ...project.timelines.filter((t) => t.trigger.type !== "load").map((t) => t.id),
        ];
        for (const active of runs) {
          const nodes = mount(project);
          const player = create(project, nodes, active);
          const duration = playbackDuration(project, active);
          for (let i = 0; i <= SAMPLES; i++) {
            const t = (duration * i) / SAMPLES;
            player.seek(t);
            await settle();
            for (const [id, values] of sampleProject(project, t, { active })) {
              const node = nodes.get(id)!;
              const shrunk = typeof values.scale === "number" && Math.abs(values.scale) < 0.01;
              for (const [property, expected] of Object.entries(values) as [
                AnimatableProperty,
                number | string,
              ][]) {
                if (property === "along") continue;
                const where = `${active ?? "load"}: ${id} ${property} at ${t.toFixed(1)} ms`;
                const actual = read(node, property);
                if (property === "shape") {
                  const want = pathTemplate(String(expected)).numbers;
                  const got = actual as readonly number[];
                  expect(got.length, `${where} points`).toBe(want.length);
                  want.forEach((n, k) =>
                    expect(Math.abs(got[k]! - n), `${where} number ${k}`).toBeLessThanOrEqual(
                      TOLERANCE.shape,
                    ),
                  );
                } else if (typeof expected === "string") {
                  parseHex(expected).forEach((channel, c) =>
                    expect(
                      Math.abs((actual as readonly number[])[c]! - channel),
                      `${where} channel ${c}`,
                    ).toBeLessThanOrEqual(TOLERANCE.backgroundColor),
                  );
                } else if (property === "rotate") {
                  // A matrix can't hold a rotation once the layer has no size.
                  if (!shrunk)
                    expect(turnApart(actual as number, expected), where).toBeLessThanOrEqual(
                      TOLERANCE.rotate,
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
      });
    }
  });
}
