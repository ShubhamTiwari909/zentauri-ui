import type { ProjectInput } from "@motion-studio/core";

/** Sample project: three dots bouncing in turn with a colour pulse, made to loop. */
const bounce = (id: string, start: number) => ({
  id: `${id}-y`,
  target: id,
  property: "y" as const,
  keyframes: [
    { t: start, v: 0, ease: "easeOut" as const },
    { t: start + 300, v: -40, ease: "easeIn" as const },
    { t: start + 600, v: 0 },
  ],
});

export const loadingDots = {
  schemaVersion: 10,
  project: { name: "Loading dots", width: 1440, height: 900 },
  elements: [
    {
      id: "backdrop",
      name: "Backdrop",
      type: "rect",
      frame: { x: 0, y: 0, width: 1440, height: 900 },
      style: { backgroundColor: "#10131a" },
    },
    ...[612, 696, 780].map((x, i) => ({
      id: `dot-${i + 1}`,
      name: `Dot ${i + 1}`,
      type: "ellipse" as const,
      frame: { x, y: 426, width: 48, height: 48 },
      style: { backgroundColor: "#7c8cff" },
    })),
    {
      id: "label",
      name: "Label",
      type: "text",
      content: "Loading",
      frame: { x: 668, y: 520, width: 104, height: 32 },
      style: { fontSize: 24, fontWeight: 600, color: "#c9cdd8" },
    },
  ],
  timelines: [
    {
      id: "loop",
      name: "Loop",
      trigger: { type: "load" },
      tracks: [
        bounce("dot-1", 0),
        bounce("dot-2", 150),
        bounce("dot-3", 300),
        {
          id: "dot-2-fill",
          target: "dot-2",
          property: "backgroundColor",
          keyframes: [
            { t: 150, v: "#7c8cff", ease: "easeInOut" },
            { t: 450, v: "#ff7ab6", ease: "easeInOut" },
            { t: 750, v: "#7c8cff" },
          ],
        },
        {
          id: "dot-3-scale",
          target: "dot-3",
          property: "scale",
          keyframes: [
            { t: 300, v: 1, ease: "easeOut" },
            { t: 600, v: 1.25, ease: "easeIn" },
            { t: 900, v: 1 },
          ],
        },
        {
          id: "label-opacity",
          target: "label",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0.4, ease: "easeInOut" },
            { t: 600, v: 1, ease: "easeInOut" },
            { t: 1200, v: 0.4 },
          ],
        },
      ],
    },
  ],
} satisfies ProjectInput;
