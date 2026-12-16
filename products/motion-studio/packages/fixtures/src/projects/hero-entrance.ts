import type { ProjectInput } from "@motion-studio/core";

/** Sample project: a landing-page hero that fades and rises in, element by element. */
export const heroEntrance = {
  schemaVersion: 10,
  project: { name: "Hero entrance", width: 1440, height: 900 },
  elements: [
    {
      id: "backdrop",
      name: "Backdrop",
      type: "rect",
      frame: { x: 0, y: 0, width: 1440, height: 900 },
      style: { backgroundColor: "#f4f1ea" },
    },
    {
      id: "orb",
      name: "Orb",
      type: "ellipse",
      frame: { x: 1010, y: 200, width: 330, height: 330 },
      style: { backgroundColor: "#ff6a3d" },
    },
    {
      id: "eyebrow",
      name: "Eyebrow",
      type: "text",
      content: "New · Spring collection",
      frame: { x: 120, y: 250, width: 520, height: 32 },
      style: { fontSize: 20, fontWeight: 600, color: "#5b5348" },
    },
    {
      id: "headline",
      name: "Headline",
      type: "text",
      content: "Explore the world",
      frame: { x: 120, y: 296, width: 860, height: 120 },
      style: { fontSize: 96, fontWeight: 800, color: "#16130f" },
    },
    {
      id: "cta",
      name: "Call to action",
      type: "rect",
      frame: { x: 120, y: 468, width: 220, height: 64 },
      style: { backgroundColor: "#16130f", borderRadius: 32 },
    },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      tracks: [
        {
          id: "orb-scale",
          target: "orb",
          property: "scale",
          keyframes: [
            { t: 0, v: 0.6, ease: [0.16, 1, 0.3, 1] },
            { t: 1200, v: 1 },
          ],
        },
        {
          id: "orb-opacity",
          target: "orb",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0, ease: "easeOut" },
            { t: 600, v: 1 },
          ],
        },
        {
          id: "eyebrow-opacity",
          target: "eyebrow",
          property: "opacity",
          keyframes: [
            { t: 150, v: 0, ease: "easeOut" },
            { t: 650, v: 1 },
          ],
        },
        {
          id: "headline-opacity",
          target: "headline",
          property: "opacity",
          keyframes: [
            { t: 250, v: 0, ease: "easeOut" },
            { t: 950, v: 1 },
          ],
        },
        {
          // Schema v6: the headline comes into focus as it rises.
          id: "headline-blur",
          target: "headline",
          property: "blur",
          keyframes: [
            { t: 250, v: 12, ease: "easeOut" },
            { t: 850, v: 0 },
          ],
        },
        {
          id: "headline-y",
          target: "headline",
          property: "y",
          keyframes: [
            { t: 250, v: 48, ease: [0.16, 1, 0.3, 1] },
            { t: 1050, v: 0 },
          ],
        },
        {
          id: "cta-opacity",
          target: "cta",
          property: "opacity",
          keyframes: [
            { t: 600, v: 0, ease: "easeOut" },
            { t: 1100, v: 1 },
          ],
        },
        {
          id: "cta-bg",
          target: "cta",
          property: "backgroundColor",
          keyframes: [
            { t: 1100, v: "#16130f", ease: "easeInOut" },
            { t: 1600, v: "#ff6a3d" },
          ],
        },
      ],
    },
  ],
} satisfies ProjectInput;
