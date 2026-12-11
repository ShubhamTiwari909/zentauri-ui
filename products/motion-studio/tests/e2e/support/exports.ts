import {
  loadProject,
  playbackDuration,
  resolveForPlayback,
  pathTemplate,
  pinProgress,
  sampleProject,
  scrollProgress,
} from "@motion-studio/core";
import { SAMPLE_PROJECTS, TOUR_PROJECTS } from "@motion-studio/fixtures";
import { expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * What the export tests share: serving a built site from disk with CDN requests answered from
 * installed packages, reading each layer's rendered values and static styles, comparing them with
 * the reference engine, and scrolling a page to a timeline's progress. Used by the exported-site
 * and examples specs.
 */

export const root = fileURLToPath(new URL("../../..", import.meta.url));
export const e2e = join(root, "tests/e2e");
export const SNAPSHOTS = join(root, "packages/exporters/src/__snapshots__");
export const BUILD = join(e2e, ".build");
export const GSAP_DIR = join(e2e, "node_modules/gsap");
export const ORIGIN = "http://export.test";
export const TYPES: Record<string, string> = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
};

export type Values = Partial<
  Record<
    | "opacity"
    | "x"
    | "y"
    | "scale"
    | "rotate"
    | "backgroundColor"
    | "draw"
    | "shape"
    | "blur"
    | "brightness"
    | "saturate"
    | "grayscale",
    number | string
  >
>;
export type Ends = Record<string, { duration: number; values: Record<string, Values> }>;

export async function version(name: string) {
  return JSON.parse(await readFile(join(e2e, "node_modules", name, "package.json"), "utf8"))
    .version;
}

export async function serve(page: Page, dir: string) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.route(`${ORIGIN}/**`, async (route) => {
    const path = normalize(new URL(route.request().url()).pathname).replace(/^\/+/, "");
    const file = path || "index.html";
    await route.fulfill({
      body: await readFile(join(dir, file)),
      contentType: TYPES[extname(file)] ?? "application/octet-stream",
    });
  });
  const gsapVersion = await version("gsap");
  await page.route(`https://cdn.jsdelivr.net/npm/gsap@${gsapVersion}/**`, async (route) => {
    const file = new URL(route.request().url()).pathname.split(`/gsap@${gsapVersion}/`)[1]!;
    await route.fulfill({
      body: await readFile(join(GSAP_DIR, file)),
      contentType: "text/javascript",
    });
  });
  const motionVersion = await version("motion");
  await page.route(`https://cdn.jsdelivr.net/npm/motion@${motionVersion}/+esm`, async (route) => {
    await route.fulfill({
      body: await readFile(join(BUILD, "motion-esm/motion.mjs")),
      contentType: "text/javascript",
    });
  });
  return errors;
}

/** The selector prefix for one stage's layers, when a page holds more than one export. */
const within = (stage?: string) => (stage ? `[data-ms-stage="${stage}"] ` : "");

/** Each element's rendered opacity, translate, uniform scale, rotation and fill. */
export async function rendered(page: Page, ids: string[], stage?: string) {
  return page.evaluate(
    ({ ids, scope }) => {
      const out: Record<
        string,
        {
          opacity: number;
          x: number;
          y: number;
          scale: number;
          rotate: number;
          fill: number[];
          draw: number;
          shape: string;
          blur: number;
          brightness: number;
          saturate: number;
          grayscale: number;
        }
      > = {};
      for (const id of ids) {
        const node = document.querySelector(`${scope}[data-ms-id="${id}"]`)!;
        const style = getComputedStyle(node);
        const numbers = (text: string) =>
          (text.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? []).map(Number);
        const m = style.transform === "none" ? [1, 0, 0, 1, 0, 0] : numbers(style.transform);
        const [a = 1, b = 0, , , e = 0, f = 0] = m;
        // The Web Animations engine moves layers with the separate translate, rotate and scale
        // properties, which the browser applies before any transform (ADR 0022).
        const [tx = 0, ty = 0] = style.translate === "none" ? [] : numbers(style.translate);
        const turn = style.rotate === "none" ? 0 : Number.parseFloat(style.rotate);
        const grow = style.scale === "none" ? 1 : Number.parseFloat(style.scale);
        // A path's shape: the d attribute (GSAP, Motion) or, while animated, the d property.
        const path = node.querySelector("path");
        const d =
          path && path.getAnimations().length > 0
            ? getComputedStyle(path)
                .getPropertyValue("d")
                .replace(/^path\("(.*)"\)$/, "$1")
            : (path?.getAttribute("d") ?? "");
        out[id] = {
          opacity: Number(style.opacity),
          x: e + tx,
          y: f + ty,
          scale: Math.hypot(a, b) * grow,
          rotate: (Math.atan2(b, a) * 180) / Math.PI + turn,
          fill: style.backgroundColor.match(/[\d.]+/g)!.map(Number),
          shape: d,
          // A path's drawn share; 1 when nothing animates it.
          draw:
            style.getPropertyValue("--ms-draw").trim() === ""
              ? 1
              : Number(style.getPropertyValue("--ms-draw")),
          // Filters as the browser renders them, with their variables resolved (schema v6).
          ...(() => {
            const fn = (name: string, fallback: number) => {
              const match = style.filter.match(new RegExp(`${name}\\(([-\\d.e]+)`));
              return match ? Number(match[1]) : fallback;
            };
            return {
              blur: fn("blur", 0),
              brightness: fn("brightness", 1),
              saturate: fn("saturate", 1),
              grayscale: fn("grayscale", 0),
            };
          })(),
        };
      }
      return out;
    },
    { ids, scope: within(stage) },
  );
}

export function hexChannels(hex: string) {
  const digits = hex.slice(1);
  return [0, 1, 2].map((i) => Number.parseInt(digits.slice(i * 2, i * 2 + 2), 16));
}

export async function expectEnd(page: Page, expected: Record<string, Values>, stage?: string) {
  const actual = await rendered(page, Object.keys(expected), stage);
  for (const [id, values] of Object.entries(expected)) {
    const got = actual[id]!;
    if (typeof values.opacity === "number")
      expect(got.opacity, `${id} opacity`).toBeCloseTo(values.opacity, 2);
    if (typeof values.x === "number")
      expect(Math.abs(got.x - values.x), `${id} x`).toBeLessThanOrEqual(0.5);
    if (typeof values.y === "number")
      expect(Math.abs(got.y - values.y), `${id} y`).toBeLessThanOrEqual(0.5);
    if (typeof values.scale === "number")
      expect(got.scale, `${id} scale`).toBeCloseTo(values.scale, 2);
    if (typeof values.rotate === "number") {
      // A page shows an angle only up to whole turns: 360° renders as 0°, and an engine that
      // writes a transform matrix reads back as 0°.
      const off = ((((got.rotate - values.rotate) % 360) + 540) % 360) - 180;
      expect(Math.abs(off), `${id} rotate`).toBeLessThanOrEqual(0.5);
    }
    if (typeof values.shape === "string") {
      const want = pathTemplate(values.shape).numbers;
      const got = pathTemplate(actual[id]!.shape).numbers;
      expect(got.length, `${id} shape points`).toBe(want.length);
      want.forEach((n, k) =>
        expect(Math.abs(got[k]! - n), `${id} shape number ${k}`).toBeLessThanOrEqual(0.1),
      );
    }
    if (typeof values.draw === "number")
      expect(Math.abs(got.draw - values.draw), `${id} draw`).toBeLessThanOrEqual(0.01);
    for (const filter of ["blur", "brightness", "saturate", "grayscale"] as const) {
      const want = values[filter];
      if (typeof want !== "number") continue;
      // Blur in px; the rest as multipliers.
      const tolerance = filter === "blur" ? 0.1 : 0.01;
      expect(Math.abs(got[filter] - want), `${id} ${filter}`).toBeLessThanOrEqual(tolerance);
    }
    if (typeof values.backgroundColor === "string") {
      hexChannels(values.backgroundColor).forEach((channel, c) =>
        expect(Math.abs(got.fill[c]! - channel), `${id} fill channel ${c}`).toBeLessThanOrEqual(
          1.5,
        ),
      );
    }
  }
}

/** Static computed styles that every target must render the same as the plain CSS export. */
export const STATIC_PROPERTIES = [
  "box-sizing",
  "left",
  "top",
  "width",
  "height",
  "margin-top",
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-right-radius",
  "border-bottom-left-radius",
  "border-top-width",
  "background-image",
  "box-shadow",
  "text-shadow",
  "color",
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-align",
  "white-space",
  // Schema v6: text styling, image fit, effects, per-side borders and outlines.
  "font-style",
  "text-decoration-line",
  "text-transform",
  "padding-top",
  "padding-left",
  "display",
  "justify-content",
  "object-fit",
  "object-position",
  "filter",
  "backdrop-filter",
  "mix-blend-mode",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  "outline-width",
] as const;

export async function staticStyles(page: Page, stage?: string) {
  return page.evaluate(
    ({ properties, scope }) => {
      // Tailwind composes box-shadow from several layers; its unused ones are transparent zeros.
      const shadows = (value: string) =>
        value
          .split(/,(?![^(]*\))/)
          .map((part) => part.trim())
          .filter((part) => !/^rgba\(0, 0, 0, 0\)( 0px)+$/.test(part))
          .join(", ") || "none";
      // An animated filter's value belongs to its timeline, not the static style, and engines
      // reach it at different moments after load; keep its place in the filter, not its value.
      const staticFilter = (style: CSSStyleDeclaration, value: string) => {
        let filter = value;
        for (const [fn, variable] of [
          ["blur", "--ms-blur"],
          ["brightness", "--ms-brightness"],
          ["saturate", "--ms-saturate"],
          ["grayscale", "--ms-grayscale"],
        ]) {
          if (style.getPropertyValue(variable!).trim() !== "")
            filter = filter.replace(new RegExp(`${fn}\\([^)]*\\)`), `${fn}(animated)`);
        }
        return filter;
      };
      const out: Record<string, Record<string, string>> = {};
      const TEXT_ONLY = new Set([
        "color",
        "font-family",
        "font-size",
        "font-weight",
        "line-height",
        "letter-spacing",
        "text-align",
        "white-space",
        "text-shadow",
        "font-style",
        "text-decoration-line",
        "text-transform",
        // Text lays itself out to sit in the middle or at the bottom; Tailwind's base styles make
        // other elements, such as images, display as blocks.
        "display",
        "justify-content",
      ]);
      for (const node of document.querySelectorAll<HTMLElement>(`${scope}[data-ms-id]`)) {
        const style = getComputedStyle(node);
        const values: Record<string, string> = {};
        // Text styles matter only where there is text (Tailwind's preflight sets line-height on all).
        const isText = node.tagName === "P";
        // Line breaks too: a formatter that folds one into a space changes the text.
        if (isText) values.text = node.innerText;
        for (const property of properties) {
          if (!isText && TEXT_ONLY.has(property)) continue;
          const value = style.getPropertyValue(property);
          values[property] =
            property === "box-shadow"
              ? shadows(value)
              : property === "filter"
                ? staticFilter(style, value)
                : value;
        }
        // A border only shows, and only has to match, when it has width.
        for (const side of ["top", "right", "bottom", "left"]) {
          if (style.getPropertyValue(`border-${side}-width`) === "0px") continue;
          values[`border-${side}-style`] = style.getPropertyValue(`border-${side}-style`);
          values[`border-${side}-color`] = style.getPropertyValue(`border-${side}-color`);
        }
        // An outline only shows, and only has to match, when it has width.
        if (style.outlineWidth !== "0px" && style.outlineStyle !== "none") {
          values["outline-style"] = style.outlineStyle;
          values["outline-color"] = style.outlineColor;
          values["outline-offset"] = style.outlineOffset;
        }
        out[node.dataset.msId!] = values;
      }
      return out;
    },
    { properties: STATIC_PROPERTIES as unknown as string[], scope: within(stage) },
  );
}

export type Interaction = {
  id: string;
  trigger:
    | { type: "hover"; target: string }
    | { type: "click"; target: string; action: "toggle" | "restart" }
    | { type: "scroll"; target: string; start: [number, number]; end: [number, number] }
    | { type: "view"; target: string; inset: number; once: boolean }
    | { type: "pin"; length: number };
  duration: number;
  start: Record<string, Values>;
  end: Record<string, Values>;
};

/**
 * Scroll the page so a scroll timeline sits at `progress`, then return the progress the page
 * actually reached (scrolling lands on whole pixels), measured as the reference defines it.
 */
export async function scrollToProgress(
  page: Page,
  trigger: { target: string; start: [number, number]; end: [number, number] },
  progress: number,
) {
  const rect = await page.evaluate(
    ({ trigger, progress }) => {
      const node = document.querySelector(`[data-ms-id="${trigger.target}"]`)!;
      const box = node.getBoundingClientRect();
      const vh = window.innerHeight;
      // Scrolling y px moves every point up y px: solve for the scroll that gives `progress`.
      const toStart = box.top + trigger.start[0] * box.height - trigger.start[1] * vh;
      const toEnd = box.top + trigger.end[0] * box.height - trigger.end[1] * vh;
      window.scrollBy(0, toStart - progress * (toStart - toEnd));
      return null;
    },
    { trigger, progress },
  );
  void rect;
  await page.waitForTimeout(200);
  const now = await page.evaluate((id) => {
    const box = document.querySelector(`[data-ms-id="${id}"]`)!.getBoundingClientRect();
    return { top: box.top, height: box.height, vh: window.innerHeight };
  }, trigger.target);
  return scrollProgress(trigger, now, now.vh);
}

/** Scroll so the pinned timeline sits at `progress`; return the progress actually reached. */
export async function scrollToPin(page: Page, progress: number) {
  await page.evaluate((progress) => {
    const box = document.querySelector("[data-ms-pin]")!.getBoundingClientRect();
    window.scrollBy(0, box.top + progress * (box.height - window.innerHeight));
  }, progress);
  await page.waitForTimeout(200);
  const now = await page.evaluate(() => {
    const box = document.querySelector("[data-ms-pin]")!.getBoundingClientRect();
    const stage = document.querySelector("[data-ms-stage]")!.getBoundingClientRect();
    return { top: box.top, height: box.height, vh: window.innerHeight, stageTop: stage.top };
  });
  return { progress: pinProgress(now, now.vh), stageTop: now.stageTop };
}

/** The reference's values for one interaction at `progress`, for the elements it moves. */
export function referenceAt(sample: string, interaction: Interaction, progress: number) {
  const all: Record<string, unknown> = { ...SAMPLE_PROJECTS, ...TOUR_PROJECTS };
  const loaded = loadProject(all[sample]);
  if (!loaded.ok) throw loaded.error;
  const project = resolveForPlayback(loaded.project);
  const t = progress * playbackDuration(project, interaction.id);
  const frame = sampleProject(project, t, { active: interaction.id });
  return Object.fromEntries(
    Object.keys(interaction.end).map((id) => [id, frame.get(id) as Values]),
  ) as Record<string, Values>;
}

/**
 * Part-way through a scroll timeline, compare with the reference over a sliver of progress
 * around where the page measured itself, not one point: an engine reads the scroll a fraction
 * of a pixel differently, and a layer that travels hundreds of pixels across the scroll (one
 * following a path) turns that into half a pixel.
 */
export async function expectAroundProgress(
  page: Page,
  sample: string,
  interaction: Interaction,
  progress: number,
  slack = 0.002,
) {
  const low = referenceAt(sample, interaction, Math.max(0, progress - slack));
  const high = referenceAt(sample, interaction, Math.min(1, progress + slack));
  const actual = await rendered(page, Object.keys(low));
  const tolerance: Partial<Record<keyof Values, number>> = {
    x: 0.5,
    y: 0.5,
    rotate: 0.5,
    opacity: 0.01,
    scale: 0.01,
    draw: 0.01,
  };
  for (const [id, values] of Object.entries(low)) {
    for (const [property, slackValue] of Object.entries(tolerance)) {
      const a = values[property as keyof Values];
      const b = high[id]?.[property as keyof Values];
      if (typeof a !== "number" || typeof b !== "number") continue;
      const got = actual[id]![property as "x"];
      expect(got, `${id} ${property}`).toBeGreaterThanOrEqual(Math.min(a, b) - slackValue!);
      expect(got, `${id} ${property}`).toBeLessThanOrEqual(Math.max(a, b) + slackValue!);
    }
  }
}
