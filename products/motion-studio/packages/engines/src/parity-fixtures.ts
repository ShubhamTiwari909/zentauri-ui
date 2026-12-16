import type { AnimatableProperty, ProjectInput } from "@motion-studio/core";

/** Parity tolerances from the MVP plan: ±0.5 px, ±0.5°, ±0.01 opacity; plus scale and colour. */
export const TOLERANCE: Record<AnimatableProperty, number> = {
  maskRadius: 0.1,
  maskX: 0.01,
  maskY: 0.01,
  contrast: 0.005,
  strokeWidth: 0.01,
  wipe: 0.01,
  borderRadius: 0.01,
  gradientMix: 0.005,
  polygonMix: 0.005,
  shadowMix: 0.005,
  x: 0.5,
  y: 0.5,
  rotate: 0.5,
  opacity: 0.01,
  scale: 0.005,
  backgroundColor: 1.5,
  draw: 0.005,
  /**
   * Per number in the path data, in viewBox units: 0.1 is 0.1% of a 100-unit box. GSAP's
   * CustomEase samples its curve, which puts it a few hundredths off mid-segment.
   */
  shape: 0.1,
  // Filters (schema v6): blur in px, the rest as multipliers.
  blur: 0.05,
  brightness: 0.005,
  saturate: 0.005,
  grayscale: 0.005,
  // Baked into X and Y for playback, so never read itself.
  along: 0.005,
};

/**
 * Animated filters (schema v6): each plays through its own CSS variable, on bezier, preset and
 * spring eases, a staggered group track, and an interaction that starts from a static filter.
 */
export const FILTERS_PROJECT: ProjectInput = {
  schemaVersion: 10,
  project: { name: "Filters", width: 800, height: 600 },
  elements: [
    {
      id: "photo",
      name: "Photo",
      type: "rect",
      frame: { x: 40, y: 40, width: 320, height: 240 },
      style: { backgroundColor: "#2c5cff", filter: { contrast: 1.2, saturate: 0.8 } },
    },
    { id: "row", name: "Row", type: "group", frame: { x: 40, y: 320, width: 400, height: 80 } },
    ...["a", "b", "c"].map((id, i) => ({
      id: `dot-${id}`,
      name: `Dot ${id}`,
      type: "ellipse" as const,
      parentId: "row",
      frame: { x: i * 120, y: 0, width: 80, height: 80 },
      style: { backgroundColor: "#ff5a3c" },
    })),
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      tracks: [
        {
          id: "photo-blur",
          target: "photo",
          property: "blur",
          keyframes: [
            { t: 0, v: 16, ease: [0.2, 0, 0, 1] },
            { t: 700, v: 0 },
          ],
        },
        {
          id: "photo-grayscale",
          target: "photo",
          property: "grayscale",
          keyframes: [
            { t: 200, v: 1, ease: "easeInOut" },
            { t: 1100, v: 0 },
          ],
        },
        {
          id: "row-brightness",
          target: "row",
          property: "brightness",
          stagger: { each: 120, from: "first" },
          keyframes: [
            { t: 0, v: 0.4, ease: { type: "spring", stiffness: 300, damping: 12, mass: 1 } },
            { t: 900, v: 1 },
          ],
        },
      ],
    },
    {
      id: "hover-photo",
      name: "Hover photo",
      trigger: { type: "hover", target: "photo" },
      tracks: [
        {
          id: "photo-saturate",
          target: "photo",
          property: "saturate",
          keyframes: [
            { t: 0, v: 0.8, ease: "easeOut" },
            { t: 300, v: 1.6 },
          ],
        },
      ],
    },
  ],
};

/** Every property and every kind of ease, including overshoot and anticipation curves. */
export const COVERAGE_PROJECT: ProjectInput = {
  schemaVersion: 10,
  project: { name: "Coverage", width: 800, height: 600 },
  elements: [
    { id: "box", name: "Box", type: "rect", frame: { x: 0, y: 0, width: 50, height: 50 } },
  ],
  timelines: [
    {
      id: "main",
      name: "Main",
      trigger: { type: "load" },
      tracks: [
        {
          id: "x",
          target: "box",
          property: "x",
          keyframes: [
            { t: 0, v: 0, ease: "easeIn" },
            { t: 600, v: 300, ease: "easeInOut" },
            { t: 1400, v: -40 },
          ],
        },
        {
          id: "y",
          target: "box",
          property: "y",
          keyframes: [
            { t: 100, v: 20, ease: [0.34, 1.56, 0.64, 1] },
            { t: 900, v: -60 },
          ],
        },
        {
          id: "r",
          target: "box",
          property: "rotate",
          keyframes: [
            { t: 0, v: 0 },
            { t: 1000, v: 270, ease: "easeOut" },
            { t: 1500, v: 90 },
          ],
        },
        {
          id: "s",
          target: "box",
          property: "scale",
          keyframes: [
            { t: 200, v: 0.2, ease: [0.36, -0.4, 0.6, 1] },
            { t: 1200, v: 1.4 },
          ],
        },
        {
          id: "o",
          target: "box",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0 },
            { t: 500, v: 1 },
          ],
        },
        {
          id: "c",
          target: "box",
          property: "backgroundColor",
          keyframes: [
            { t: 300, v: "#0a84ff", ease: "easeInOut" },
            { t: 1300, v: "#ff2d5580" },
          ],
        },
      ],
    },
  ],
};

/** A small seeded random generator, so "random" curves are the same on every run. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Curves a person could draw in the graph editor: x in 0–1, y anywhere in −0.3–1.3 (the editor's
 * range), rounded to its 0.01 grid. One element per curve, each animating x through 3 keys.
 */
export function randomCurveProject(seed: number, count = 12): ProjectInput {
  const random = mulberry32(seed);
  const grid = (min: number, max: number) => Math.round((min + random() * (max - min)) * 100) / 100;
  const curve = () =>
    [grid(0, 1), grid(-0.3, 1.3), grid(0, 1), grid(-0.3, 1.3)] as [number, number, number, number];
  const ids = Array.from({ length: count }, (_, i) => `box-${i + 1}`);
  return {
    schemaVersion: 10,
    project: { name: "Random curves", width: 800, height: 600 },
    elements: ids.map((id) => ({
      id,
      name: id,
      type: "rect",
      frame: { x: 0, y: 0, width: 20, height: 20 },
    })),
    timelines: [
      {
        id: "main",
        name: "Main",
        trigger: { type: "load" },
        markers: [{ id: "middle", t: 600, label: "Middle" }],
        tracks: ids.map((id) => ({
          id: `${id}-x`,
          target: id,
          property: "x" as const,
          keyframes: [
            { t: 0, v: grid(-200, 200), ease: curve() },
            { t: 400 + Math.round(random() * 400), v: grid(-200, 200), ease: curve() },
            { t: 1200, v: grid(-200, 200) },
          ],
        })),
      },
    ],
  };
}

/**
 * Schema v3 features engines must agree on: a statically rotated element that also animates its
 * rotation, a rotated element with no tracks, and a group whose child animates inside it.
 */
export const V3_PROJECT: ProjectInput = {
  schemaVersion: 10,
  project: { name: "Schema v3", width: 800, height: 600 },
  elements: [
    {
      id: "spun",
      name: "Spun",
      type: "rect",
      frame: { x: 0, y: 0, width: 50, height: 50, rotation: 30 },
    },
    {
      id: "tilted",
      name: "Tilted",
      type: "rect",
      frame: { x: 100, y: 0, width: 50, height: 50, rotation: -12 },
    },
    {
      id: "group",
      name: "Group",
      type: "group",
      frame: { x: 200, y: 200, width: 200, height: 200, rotation: 45 },
    },
    {
      id: "child",
      name: "Child",
      type: "ellipse",
      parentId: "group",
      frame: { x: 20, y: 20, width: 40, height: 40 },
    },
  ],
  timelines: [
    {
      id: "main",
      name: "Main",
      trigger: { type: "load" },
      markers: [],
      tracks: [
        {
          id: "spun-rotate",
          target: "spun",
          property: "rotate",
          keyframes: [
            { t: 0, v: 0, ease: "easeInOut" },
            { t: 800, v: 180 },
          ],
        },
        {
          id: "group-scale",
          target: "group",
          property: "scale",
          keyframes: [
            { t: 0, v: 0.5, ease: "easeOut" },
            { t: 600, v: 1 },
          ],
        },
        {
          id: "child-x",
          target: "child",
          property: "x",
          keyframes: [
            { t: 100, v: 0, ease: [0.3, 1.4, 0.6, 1] },
            { t: 900, v: 120 },
          ],
        },
      ],
    },
  ],
};

/**
 * Schema v4 features engines must agree on: springs (under-, over- and critically damped, one
 * cut short by its segment, one on a colour), stagger from the first, last and middle child over
 * odd and even counts (one rotating children that share a tilt), and hover and click timelines.
 */
export const V4_PROJECT: ProjectInput = {
  schemaVersion: 10,
  project: { name: "Schema v4", width: 800, height: 600 },
  elements: [
    { id: "bouncy", name: "Bouncy", type: "rect", frame: { x: 0, y: 0, width: 40, height: 40 } },
    { id: "heavy", name: "Heavy", type: "rect", frame: { x: 0, y: 60, width: 40, height: 40 } },
    { id: "exact", name: "Exact", type: "rect", frame: { x: 0, y: 120, width: 40, height: 40 } },
    { id: "row", name: "Row", type: "group", frame: { x: 100, y: 0, width: 400, height: 40 } },
    ...["a", "b", "c", "d"].map((letter, i) => ({
      id: `row-${letter}`,
      name: `Row ${letter}`,
      type: "ellipse" as const,
      parentId: "row",
      frame: { x: i * 60, y: 0, width: 40, height: 40, rotation: 15 },
    })),
    {
      id: "column",
      name: "Column",
      type: "group",
      frame: { x: 100, y: 100, width: 40, height: 300 },
    },
    ...["a", "b", "c", "d", "e"].map((letter, i) => ({
      id: `column-${letter}`,
      name: `Column ${letter}`,
      type: "rect" as const,
      parentId: "column",
      frame: { x: 0, y: i * 60, width: 40, height: 40 },
    })),
    { id: "card", name: "Card", type: "rect", frame: { x: 400, y: 200, width: 200, height: 120 } },
    {
      id: "button",
      name: "Button",
      type: "rect",
      frame: { x: 400, y: 400, width: 120, height: 40 },
    },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      markers: [],
      tracks: [
        {
          id: "bouncy-x",
          target: "bouncy",
          property: "x",
          keyframes: [
            { t: 0, v: 0, ease: { type: "spring", stiffness: 400, damping: 8, mass: 1 } },
            // Cut short: this spring is still ringing at 500 ms and lands on the key.
            { t: 500, v: 200 },
          ],
        },
        {
          id: "heavy-y",
          target: "heavy",
          property: "y",
          keyframes: [
            { t: 100, v: 0, ease: { type: "spring", stiffness: 80, damping: 40, mass: 2 } },
            { t: 1400, v: 120, ease: "easeOut" },
            { t: 1700, v: 100 },
          ],
        },
        {
          id: "exact-scale",
          target: "exact",
          property: "scale",
          // Critically damped: damping = 2√(stiffness · mass) = 40.
          keyframes: [
            { t: 0, v: 0.5, ease: { type: "spring", stiffness: 100, damping: 40, mass: 4 } },
            { t: 1200, v: 1.5 },
          ],
        },
        {
          id: "exact-fill",
          target: "exact",
          property: "backgroundColor",
          keyframes: [
            { t: 0, v: "#ff6a3d", ease: { type: "spring", stiffness: 200, damping: 12, mass: 1 } },
            { t: 900, v: "#2a52be" },
          ],
        },
        {
          id: "row-y",
          target: "row",
          property: "y",
          stagger: { each: 90, from: "center" },
          keyframes: [
            { t: 0, v: 40, ease: "easeOut" },
            { t: 400, v: 0 },
          ],
        },
        {
          id: "row-rotate",
          target: "row",
          property: "rotate",
          stagger: { each: 60, from: "last" },
          keyframes: [
            { t: 200, v: -90, ease: [0.3, 1.4, 0.6, 1] },
            { t: 700, v: 0 },
          ],
        },
        {
          id: "column-opacity",
          target: "column",
          property: "opacity",
          stagger: { each: 120, from: "center" },
          keyframes: [
            { t: 0, v: 0 },
            { t: 300, v: 1 },
          ],
        },
        {
          id: "column-x",
          target: "column",
          property: "x",
          stagger: { each: 70, from: "first" },
          keyframes: [
            { t: 0, v: -50, ease: { type: "spring", stiffness: 250, damping: 15, mass: 1 } },
            { t: 800, v: 0 },
          ],
        },
      ],
    },
    {
      id: "lift",
      name: "Lift",
      trigger: { type: "hover", target: "card" },
      markers: [{ id: "up", t: 300, label: "Up" }],
      tracks: [
        {
          id: "card-y",
          target: "card",
          property: "y",
          keyframes: [
            { t: 0, v: 0, ease: { type: "spring", stiffness: 300, damping: 18, mass: 1 } },
            { t: 700, v: -16 },
          ],
        },
        {
          id: "card-scale",
          target: "card",
          property: "scale",
          keyframes: [
            { t: 0, v: 1, ease: "easeOut" },
            { t: 300, v: 1.04 },
          ],
        },
      ],
    },
    {
      id: "press",
      name: "Press",
      trigger: { type: "click", target: "button", action: "toggle" },
      markers: [],
      tracks: [
        {
          id: "button-fill",
          target: "button",
          property: "backgroundColor",
          keyframes: [
            { t: 0, v: "#16130f", ease: "easeInOut" },
            { t: 400, v: "#ff6a3d" },
          ],
        },
        {
          id: "button-rotate",
          target: "button",
          property: "rotate",
          keyframes: [
            { t: 100, v: 0, ease: { type: "spring", stiffness: 500, damping: 14, mass: 1 } },
            { t: 600, v: 8 },
          ],
        },
      ],
    },
  ],
};

/**
 * Schema v5 features engines must agree on: paths drawn by their `draw` property (eased, sprung
 * and staggered over a group of paths), a scroll timeline and an in-view timeline.
 */
export const V5_PROJECT: ProjectInput = {
  schemaVersion: 10,
  project: { name: "Schema v5", width: 800, height: 600 },
  elements: [
    {
      id: "wave",
      name: "Wave",
      type: "path",
      d: "M0 50 C 50 0, 150 100, 200 50",
      viewBox: [0, 0, 200, 100],
      frame: { x: 0, y: 0, width: 400, height: 200 },
      style: { stroke: "#2a52be", strokeWidth: 6 },
    },
    { id: "marks", name: "Marks", type: "group", frame: { x: 0, y: 300, width: 400, height: 100 } },
    ...["a", "b", "c"].map((letter, i) => ({
      id: `mark-${letter}`,
      name: `Mark ${letter}`,
      type: "path" as const,
      parentId: "marks",
      d: "M0 0 L 100 100",
      viewBox: [0, 0, 100, 100] as [number, number, number, number],
      frame: { x: i * 120, y: 0, width: 100, height: 100 },
    })),
    {
      id: "check",
      name: "Check",
      type: "path",
      d: "M10 50 L 40 80 L 90 20",
      viewBox: [0, 0, 100, 100],
      frame: { x: 500, y: 300, width: 100, height: 100 },
    },
    { id: "panel", name: "Panel", type: "rect", frame: { x: 500, y: 0, width: 200, height: 200 } },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      markers: [],
      tracks: [
        {
          id: "wave-draw",
          target: "wave",
          property: "draw",
          keyframes: [
            { t: 0, v: 0, ease: "easeInOut" },
            { t: 900, v: 1 },
          ],
        },
        {
          id: "marks-draw",
          target: "marks",
          property: "draw",
          stagger: { each: 150, from: "last" },
          keyframes: [
            { t: 200, v: 0, ease: { type: "spring", stiffness: 120, damping: 14, mass: 1 } },
            { t: 1000, v: 1 },
          ],
        },
      ],
    },
    {
      id: "scrolled",
      name: "Scrolled",
      trigger: { type: "scroll", target: "panel", start: [0, 1], end: [0.5, 0.5] },
      markers: [],
      tracks: [
        {
          id: "panel-y",
          target: "panel",
          property: "y",
          keyframes: [
            { t: 0, v: 80 },
            { t: 1000, v: 0 },
          ],
        },
        {
          id: "check-draw",
          target: "check",
          property: "draw",
          keyframes: [
            { t: 300, v: 0 },
            { t: 1000, v: 1 },
          ],
        },
      ],
    },
    {
      id: "seen",
      name: "Seen",
      trigger: { type: "view", target: "panel", inset: 0.1, once: true },
      markers: [],
      tracks: [
        {
          id: "panel-fill",
          target: "panel",
          property: "backgroundColor",
          keyframes: [
            { t: 0, v: "#ffffff", ease: "easeOut" },
            { t: 500, v: "#ff6a3d" },
          ],
        },
      ],
    },
  ],
};

/**
 * Morphing and pinning (Phase 7 extras): shapes that morph on load (with a spring and a bezier)
 * and in a pinned scroll timeline, beside ordinary tracks.
 */
export const MORPH_PIN_PROJECT: ProjectInput = {
  schemaVersion: 10,
  project: { name: "Morph and pin", width: 800, height: 600 },
  elements: [
    {
      id: "blob",
      name: "Blob",
      type: "path",
      d: "M 10 10 L 90 10 L 90 90 L 10 90 Z",
      viewBox: [0, 0, 100, 100],
      frame: { x: 0, y: 0, width: 200, height: 200 },
      style: { stroke: "#2a52be", strokeWidth: 4, fill: "#2a52be33" },
    },
    {
      id: "wave",
      name: "Wave",
      type: "path",
      d: "M 0 50 C 25 0, 75 100, 100 50",
      viewBox: [0, 0, 100, 100],
      frame: { x: 300, y: 0, width: 300, height: 150 },
    },
    { id: "bar", name: "Bar", type: "rect", frame: { x: 0, y: 500, width: 800, height: 20 } },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      markers: [],
      tracks: [
        {
          id: "blob-shape",
          target: "blob",
          property: "shape",
          keyframes: [
            {
              t: 0,
              v: "M 10 10 L 90 10 L 90 90 L 10 90 Z",
              ease: { type: "spring", stiffness: 200, damping: 12, mass: 1 },
            },
            { t: 800, v: "M 50 5 L 95 50 L 50 95 L 5 50 Z", ease: "easeInOut" },
            { t: 1400, v: "M 30 30 L 70 30 L 70 70 L 30 70 Z" },
          ],
        },
      ],
    },
    {
      id: "story",
      name: "Story",
      trigger: { type: "pin", length: 2 },
      markers: [],
      tracks: [
        {
          id: "wave-shape",
          target: "wave",
          property: "shape",
          keyframes: [
            { t: 0, v: "M 0 50 C 25 0, 75 100, 100 50", ease: "easeOut" },
            { t: 1000, v: "M 0 50 C 25 100, 75 0, 100 50" },
          ],
        },
        {
          id: "bar-x",
          target: "bar",
          property: "x",
          keyframes: [
            { t: 0, v: -800 },
            { t: 1000, v: 0 },
          ],
        },
      ],
    },
  ],
};

/**
 * Split text (schema v6): a title's letters rise on a spring from the middle out, its words
 * fade in turn on a bezier, and on hover its letters tilt one after another.
 */
export const SPLIT_TEXT_PROJECT: ProjectInput = {
  schemaVersion: 10,
  project: { name: "Split", width: 800, height: 400 },
  elements: [
    {
      id: "title",
      name: "Title",
      type: "text",
      content: "Split me\nin turn",
      frame: { x: 40, y: 40, width: 600, height: 160 },
      style: { fontSize: 48 },
    },
    {
      id: "caption",
      name: "Caption",
      type: "text",
      content: "One word at a time",
      frame: { x: 40, y: 240, width: 600, height: 40 },
    },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      tracks: [
        {
          id: "title-y",
          target: "title",
          property: "y",
          stagger: { each: 40, from: "center", by: "letter" },
          keyframes: [
            { t: 0, v: 30, ease: { type: "spring", stiffness: 300, damping: 14, mass: 1 } },
            { t: 900, v: 0 },
          ],
        },
        {
          id: "caption-opacity",
          target: "caption",
          property: "opacity",
          stagger: { each: 120, from: "first", by: "word" },
          keyframes: [
            { t: 100, v: 0, ease: [0.4, 0, 0.2, 1] },
            { t: 500, v: 1 },
          ],
        },
      ],
    },
    {
      id: "hover-title",
      name: "Hover title",
      trigger: { type: "hover", target: "title" },
      tracks: [
        {
          id: "title-rotate",
          target: "title",
          property: "rotate",
          stagger: { each: 30, from: "first", by: "letter" },
          keyframes: [
            { t: 0, v: 0, ease: "easeOut" },
            { t: 250, v: -8 },
          ],
        },
      ],
    },
  ],
};

/**
 * Following a path (schema v6): a dot rides a curve on an eased track and turns with it, and on
 * hover runs back along an arc. Playback bakes both into X, Y and Rotate tracks.
 */
export const FOLLOW_PATH_PROJECT: ProjectInput = {
  schemaVersion: 10,
  project: { name: "Follow", width: 800, height: 600 },
  elements: [
    {
      id: "curve",
      name: "Curve",
      type: "path",
      d: "M0 80 C40 0 80 0 120 80 S200 160 240 80",
      viewBox: [0, 0, 240, 160],
      frame: { x: 80, y: 80, width: 480, height: 320 },
      style: { stroke: "#2c5cff", strokeWidth: 3 },
    },
    {
      id: "arc",
      name: "Arc",
      type: "path",
      d: "M10 90 A80 80 0 0 1 170 90",
      viewBox: [0, 0, 180, 100],
      frame: { x: 80, y: 420, width: 360, height: 200 },
    },
    { id: "dot", name: "Dot", type: "ellipse", frame: { x: 0, y: 0, width: 24, height: 24 } },
    { id: "chip", name: "Chip", type: "rect", frame: { x: 600, y: 500, width: 40, height: 20 } },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      tracks: [
        {
          id: "dot-along",
          target: "dot",
          property: "along",
          path: { target: "curve", orient: true },
          keyframes: [
            { t: 100, v: 0, ease: "easeInOut" },
            { t: 1300, v: 1 },
          ],
        },
      ],
    },
    {
      id: "hover-chip",
      name: "Hover chip",
      trigger: { type: "hover", target: "chip" },
      tracks: [
        {
          id: "chip-along",
          target: "chip",
          property: "along",
          path: { target: "arc" },
          keyframes: [
            { t: 0, v: 1, ease: [0.2, 0, 0, 1] },
            { t: 600, v: 0 },
          ],
        },
      ],
    },
  ],
};
