import type { ProjectInput } from "@motion-studio/core";
import {
  CANVAS,
  header,
  headerTracks,
  label,
  TOUR,
  type ElementInput,
  type TrackInput,
} from "./shared";

/**
 * Tour: what paths can do. A stroke draws itself (draw), an outline morphs into another with
 * the same points (shape), and two layers follow a path (along), one of them turning with it.
 */

/** Eight points around (60, 60): every other one at `inner`, so equal radii make an octagon. */
function polygon(outer: number, inner: number) {
  const points = Array.from({ length: 8 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 4;
    const radius = i % 2 === 0 ? outer : inner;
    const x = Math.round((60 + radius * Math.cos(angle)) * 10) / 10;
    const y = Math.round((60 + radius * Math.sin(angle)) * 10) / 10;
    return `${x} ${y}`;
  });
  return `M${points[0]} ${points
    .slice(1)
    .map((point) => `L ${point}`)
    .join(" ")} Z`;
}

const OCTAGON = polygon(52, 52);
const STAR = polygon(56, 22);

/** The route the followers ride: it starts at (0, 100) of its 1200 × 200 view box. */
const ROUTE = { x: 120, y: 600, width: 1200, height: 200 };
const START = { x: ROUTE.x, y: ROUTE.y + 100 };

const elements: ElementInput[] = [
  ...header(
    "Tour: Paths and shapes",
    "Path layers can draw themselves, morph into another outline, and carry other layers along.",
  ),
  ...label("draw", 96, 190, "Draw", "draw: 0 → 1", 520),
  {
    id: "signature",
    name: "Signature",
    type: "path",
    d: "M0 60 C 40 0, 80 0, 100 50 S 160 110, 200 60 S 260 0, 300 50 S 360 110, 400 60",
    viewBox: [0, 0, 400, 120],
    frame: { x: 96, y: 270, width: 400, height: 120 },
    style: { stroke: TOUR.warm, strokeWidth: 6, strokeLinecap: "round" },
  },
  ...label("morph", 720, 190, "Morph", "shape: octagon → star, same 8 points", 560),
  {
    id: "morph-shape",
    name: "Morphing shape",
    type: "path",
    d: OCTAGON,
    viewBox: [0, 0, 120, 120],
    frame: { x: 760, y: 250, width: 160, height: 160 },
    style: { fill: TOUR.accent, stroke: TOUR.ink, strokeWidth: 2 },
  },
  ...label("follow", 96, 470, "Follow a path", 'along: 0 → 1, path: { target: "route" }', 560),
  ...label("orient", 720, 470, "…and turn with it", "along: 0 → 0.86, orient: true", 560),
  {
    id: "route",
    name: "Route",
    type: "path",
    d: "M0 100 C 150 0, 300 0, 450 100 S 750 200, 900 100 S 1100 20, 1200 100",
    viewBox: [0, 0, 1200, 200],
    frame: ROUTE,
    style: { stroke: "#ffffff40", strokeWidth: 3, strokeLinecap: "round" },
  },
  {
    // Followers sit with their centre on the route's start.
    id: "follower-dot",
    name: "Dot",
    type: "ellipse",
    frame: { x: START.x - 14, y: START.y - 14, width: 28, height: 28 },
    style: { backgroundColor: TOUR.green },
  },
  {
    id: "follower-arrow",
    name: "Arrow",
    type: "rect",
    frame: { x: START.x - 24, y: START.y - 8, width: 48, height: 16 },
    style: { backgroundColor: TOUR.pink, borderRadius: [2, 8, 8, 2] },
  },
];

const tracks: TrackInput[] = [
  {
    id: "signature-draw",
    target: "signature",
    property: "draw",
    keyframes: [
      { t: 300, v: 0, ease: "easeInOut" },
      { t: 1700, v: 1 },
    ],
  },
  {
    id: "morph-shape-shape",
    target: "morph-shape",
    property: "shape",
    keyframes: [
      { t: 500, v: OCTAGON, ease: { type: "spring", stiffness: 140, damping: 12, mass: 1 } },
      { t: 1500, v: STAR },
    ],
  },
  {
    id: "morph-shape-rotate",
    target: "morph-shape",
    property: "rotate",
    keyframes: [
      { t: 500, v: 0, ease: "easeInOut" },
      { t: 1500, v: 45 },
    ],
  },
  {
    id: "route-draw",
    target: "route",
    property: "draw",
    keyframes: [
      { t: 200, v: 0, ease: "easeOut" },
      { t: 1000, v: 1 },
    ],
  },
  {
    id: "follower-dot-along",
    target: "follower-dot",
    property: "along",
    path: { target: "route" },
    keyframes: [
      { t: 600, v: 0, ease: "easeInOut" },
      { t: 2600, v: 1 },
    ],
  },
  {
    id: "follower-arrow-along",
    target: "follower-arrow",
    property: "along",
    path: { target: "route", orient: true },
    // It stops short of the end, so the two followers don't finish on top of each other.
    keyframes: [
      { t: 900, v: 0, ease: "easeInOut" },
      { t: 2700, v: 0.86 },
    ],
  },
];

export const tourPaths = {
  schemaVersion: 10,
  project: { name: "Tour: Paths and shapes", ...CANVAS },
  elements,
  timelines: [
    {
      id: "load",
      name: "On load",
      trigger: { type: "load" },
      markers: [],
      tracks: [...headerTracks, ...tracks],
    },
  ],
} satisfies ProjectInput;
