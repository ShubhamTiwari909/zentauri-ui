import type { ProjectInput } from "@motion-studio/core";

/** A 48-point circle and star: one template, so one morphs into the other. */
const CIRCLE =
  "M 100 20 L 110.44 20.68 L 120.71 22.73 L 130.61 26.09 L 140 30.72 L 148.70 36.53 L 156.57 43.43 L 163.47 51.30 L 169.28 60 L 173.91 69.39 L 177.27 79.29 L 179.32 89.56 L 180 100 L 179.32 110.44 L 177.27 120.71 L 173.91 130.61 L 169.28 140 L 163.47 148.70 L 156.57 156.57 L 148.70 163.47 L 140 169.28 L 130.61 173.91 L 120.71 177.27 L 110.44 179.32 L 100 180 L 89.56 179.32 L 79.29 177.27 L 69.39 173.91 L 60 169.28 L 51.30 163.47 L 43.43 156.57 L 36.53 148.70 L 30.72 140 L 26.09 130.61 L 22.73 120.71 L 20.68 110.44 L 20 100 L 20.68 89.56 L 22.73 79.29 L 26.09 69.39 L 30.72 60 L 36.53 51.30 L 43.43 43.43 L 51.30 36.53 L 60 30.72 L 69.39 26.09 L 79.29 22.73 L 89.56 20.68 Z";
const STAR =
  "M 100 15 L 109.82 25.44 L 116.93 36.81 L 121.29 48.61 L 122.92 60.31 L 124.33 68.30 L 135.18 64.82 L 147.24 63.75 L 160.04 65.33 L 173.10 69.72 L 178.32 79.01 L 170.68 90.69 L 161.50 100 L 151.27 106.75 L 140.49 110.85 L 140.54 116.79 L 146.48 126.83 L 150.34 138.63 L 151.80 151.80 L 150.55 165.88 L 138.58 166.83 L 125.78 162.25 L 114.90 155.62 L 106.24 147.38 L 100 138 L 93.76 147.38 L 85.10 155.62 L 74.22 162.25 L 61.42 166.83 L 49.45 165.88 L 48.20 151.80 L 49.66 138.63 L 53.52 126.83 L 59.46 116.79 L 59.51 110.85 L 48.73 106.75 L 38.50 100 L 29.32 90.69 L 21.68 79.01 L 26.90 69.72 L 39.96 65.33 L 52.76 63.75 L 64.82 64.82 L 75.67 68.30 L 77.08 60.31 L 78.71 48.61 L 83.07 36.81 L 90.18 25.44 Z";

/**
 * Sample project: a shape that shifts. On load a circle springs into a star; then the whole
 * animation pins to the top of the window for two windows of scroll while the star turns, a
 * wave flips, the captions swap and a progress bar fills. It exercises path
 * morphing (the shape property) and pinned scroll.
 */
export const shapeShift = {
  schemaVersion: 11,
  project: { name: "Shape shift", width: 1440, height: 900 },
  elements: [
    {
      id: "backdrop",
      name: "Backdrop",
      type: "rect",
      frame: { x: 0, y: 0, width: 1440, height: 900 },
      style: { backgroundColor: "#16130f" },
    },
    {
      id: "blob",
      name: "Blob",
      type: "path",
      d: CIRCLE,
      viewBox: [0, 0, 200, 200],
      frame: { x: 160, y: 210, width: 480, height: 480 },
      style: { stroke: "#ff9a5a", strokeWidth: 4, fill: "#ff9a5a33" },
    },
    {
      id: "wave",
      name: "Wave",
      type: "path",
      d: "M 0 50 C 25 0, 75 100, 100 50",
      viewBox: [0, 0, 100, 100],
      frame: { x: 760, y: 160, width: 520, height: 160 },
      style: { stroke: "#7fd1b9", strokeWidth: 5 },
    },
    {
      id: "caption-one",
      name: "First caption",
      type: "text",
      content: "Every shape\nhas a next one.",
      frame: { x: 760, y: 400, width: 560, height: 200 },
      style: {
        fontFamily: "serif",
        fontSize: 64,
        fontWeight: 700,
        lineHeight: 1.05,
        color: "#f6f2ea",
      },
    },
    {
      id: "caption-two",
      name: "Second caption",
      type: "text",
      content: "Scroll, and it\nbecomes it.",
      frame: { x: 760, y: 400, width: 560, height: 200 },
      style: {
        fontFamily: "serif",
        fontSize: 64,
        fontWeight: 700,
        lineHeight: 1.05,
        color: "#ff9a5a",
      },
    },
    {
      id: "progress",
      name: "Progress",
      type: "rect",
      frame: { x: 0, y: 880, width: 1440, height: 20 },
      style: { backgroundColor: "#7fd1b9" },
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
          id: "blob-shape",
          target: "blob",
          property: "shape",
          keyframes: [
            { t: 200, v: CIRCLE, ease: { type: "spring", stiffness: 160, damping: 14, mass: 1 } },
            { t: 1200, v: STAR },
          ],
        },
        {
          id: "caption-one-opacity",
          target: "caption-one",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0, ease: "easeOut" },
            { t: 500, v: 1 },
          ],
        },
      ],
    },
    {
      id: "story",
      name: "Story",
      trigger: { type: "pin", length: 2 },
      markers: [{ id: "halfway", t: 500, label: "Halfway" }],
      tracks: [
        {
          id: "blob-rotate",
          target: "blob",
          property: "rotate",
          keyframes: [
            { t: 0, v: 0, ease: "easeInOut" },
            { t: 1000, v: 45 },
          ],
        },
        {
          id: "wave-shape",
          target: "wave",
          property: "shape",
          keyframes: [
            { t: 0, v: "M 0 50 C 25 0, 75 100, 100 50", ease: "easeInOut" },
            { t: 1000, v: "M 0 50 C 25 100, 75 0, 100 50" },
          ],
        },
        {
          id: "caption-two-opacity",
          target: "caption-two",
          property: "opacity",
          keyframes: [
            { t: 400, v: 0, ease: "easeOut" },
            { t: 700, v: 1 },
          ],
        },
        {
          id: "caption-one-y",
          target: "caption-one",
          property: "y",
          keyframes: [
            { t: 300, v: 0, ease: "easeIn" },
            { t: 600, v: -40 },
          ],
        },
        {
          id: "progress-x",
          target: "progress",
          property: "x",
          keyframes: [
            { t: 0, v: -1440 },
            { t: 1000, v: 0 },
          ],
        },
      ],
    },
  ],
} satisfies ProjectInput;
