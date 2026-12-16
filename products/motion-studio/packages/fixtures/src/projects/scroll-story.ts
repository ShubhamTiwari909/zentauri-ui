import type { ProjectInput } from "@motion-studio/core";

/**
 * Sample project: a page section that draws itself. On load, an underline and three icons draw
 * in (the icons staggered, with a spring); as the page scrolls, a chart's line draws and its
 * panel rises, a dot riding its tip; and a badge pops while it's in view. It exercises schema v5:
 * paths and their draw property, a scroll timeline and an in-view timeline; and schema v6: a
 * layer following a path.
 */
export const scrollStory = {
  schemaVersion: 10,
  project: { name: "Scroll story", width: 1440, height: 900 },
  elements: [
    {
      id: "backdrop",
      name: "Backdrop",
      type: "rect",
      frame: { x: 0, y: 0, width: 1440, height: 900 },
      style: { backgroundColor: "#f6f2ea" },
    },
    {
      id: "heading",
      name: "Heading",
      type: "text",
      content: "Draw, scroll, reveal",
      frame: { x: 120, y: 90, width: 900, height: 96 },
      style: { fontFamily: "serif", fontSize: 80, fontWeight: 700, color: "#1f1a14" },
    },
    {
      id: "underline",
      name: "Underline",
      type: "path",
      d: "M0 20 C 120 0, 240 40, 360 18 S 600 8, 720 24",
      viewBox: [0, 0, 720, 40],
      frame: { x: 120, y: 196, width: 720, height: 40 },
      style: { stroke: "#ff6a3d", strokeWidth: 6 },
    },
    {
      id: "icons",
      name: "Icons",
      type: "group",
      frame: { x: 120, y: 300, width: 360, height: 96 },
    },
    {
      id: "icon-ring",
      name: "Ring",
      type: "path",
      parentId: "icons",
      d: "M48 8 A 40 40 0 1 1 47.9 8",
      viewBox: [0, 0, 96, 96],
      frame: { x: 0, y: 0, width: 96, height: 96 },
      style: { stroke: "#2a52be", strokeWidth: 5 },
    },
    {
      id: "icon-check",
      name: "Check",
      type: "path",
      parentId: "icons",
      d: "M20 50 L 40 70 L 78 28",
      viewBox: [0, 0, 96, 96],
      frame: { x: 132, y: 0, width: 96, height: 96 },
      style: { stroke: "#2a52be", strokeWidth: 5 },
    },
    {
      id: "icon-star",
      name: "Star",
      type: "path",
      parentId: "icons",
      d: "M48 10 L 58 38 L 88 38 L 64 56 L 72 86 L 48 68 L 24 86 L 32 56 L 8 38 L 38 38 Z",
      viewBox: [0, 0, 96, 96],
      frame: { x: 264, y: 0, width: 96, height: 96 },
      style: { stroke: "#2a52be", strokeWidth: 5, fill: "#2a52be22" },
    },
    {
      id: "panel",
      name: "Chart panel",
      type: "rect",
      frame: { x: 120, y: 480, width: 620, height: 340 },
      style: {
        backgroundColor: "#ffffff",
        borderRadius: 20,
        shadows: [{ x: 0, y: 16, blur: 40, spread: -16, color: "#1f1a1433" }],
      },
    },
    {
      id: "chart",
      name: "Chart line",
      type: "path",
      d: "M0 200 L 90 150 L 180 170 L 270 90 L 360 110 L 450 40 L 540 60",
      viewBox: [0, 0, 540, 220],
      frame: { x: 160, y: 540, width: 540, height: 220 },
      style: { stroke: "#2f9e6b", strokeWidth: 4, strokeLinecap: "round" },
    },
    {
      // Schema v6: a dot that rides the chart line, at the tip of its drawing.
      id: "chart-dot",
      name: "Chart dot",
      type: "ellipse",
      frame: { x: 152, y: 732, width: 16, height: 16 },
      style: { backgroundColor: "#2c5cff", borderWidth: 3, borderColor: "#ffffff" },
    },
    {
      id: "badge",
      name: "Badge",
      type: "ellipse",
      frame: { x: 960, y: 540, width: 240, height: 240 },
      style: { backgroundColor: "#2a52be" },
    },
    {
      id: "badge-label",
      name: "Badge label",
      type: "text",
      content: "New",
      frame: { x: 960, y: 630, width: 240, height: 60 },
      style: { fontSize: 44, fontWeight: 800, textAlign: "center", color: "#ffffff" },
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
          id: "underline-draw",
          target: "underline",
          property: "draw",
          keyframes: [
            { t: 200, v: 0, ease: "easeInOut" },
            { t: 1100, v: 1 },
          ],
        },
        {
          id: "icons-draw",
          target: "icons",
          property: "draw",
          stagger: { each: 150, from: "first" },
          keyframes: [
            { t: 500, v: 0, ease: { type: "spring", stiffness: 120, damping: 16, mass: 1 } },
            { t: 1300, v: 1 },
          ],
        },
      ],
    },
    {
      id: "chart-scroll",
      name: "Chart",
      // The trigger is a layer that only draws: a layer that moves would move its own start line.
      trigger: { type: "scroll", target: "chart", start: [0, 1], end: [0.5, 0.5] },
      markers: [],
      tracks: [
        {
          id: "panel-y",
          target: "panel",
          property: "y",
          keyframes: [
            { t: 0, v: 60, ease: "easeOut" },
            { t: 600, v: 0 },
          ],
        },
        {
          id: "chart-draw",
          target: "chart",
          property: "draw",
          keyframes: [
            { t: 200, v: 0 },
            { t: 1000, v: 1 },
          ],
        },
        {
          id: "chart-dot-along",
          target: "chart-dot",
          property: "along",
          path: { target: "chart" },
          keyframes: [
            { t: 200, v: 0 },
            { t: 1000, v: 1 },
          ],
        },
      ],
    },
    {
      id: "badge-view",
      name: "Badge",
      trigger: { type: "view", target: "badge-label", inset: 0.15, once: false },
      markers: [],
      tracks: [
        {
          id: "badge-scale",
          target: "badge",
          property: "scale",
          keyframes: [
            { t: 0, v: 0.6, ease: { type: "spring", stiffness: 300, damping: 15, mass: 1 } },
            { t: 700, v: 1 },
          ],
        },
        {
          id: "badge-opacity",
          target: "badge",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0, ease: "easeOut" },
            { t: 300, v: 1 },
          ],
        },
        {
          id: "label-opacity",
          target: "badge-label",
          property: "opacity",
          keyframes: [
            { t: 150, v: 0, ease: "easeOut" },
            { t: 450, v: 1 },
          ],
        },
      ],
    },
  ],
} satisfies ProjectInput;
