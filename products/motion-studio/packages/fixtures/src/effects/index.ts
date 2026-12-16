import { ProjectSchema, type Track } from "@motion-studio/core";
export function effectsScene() {
  const frame = { x: 0, y: 0, width: 400, height: 300 };
  const track = (target: string, property: Track["property"], a: number, b: number) => ({
    id: target + "-" + property.toLowerCase(),
    target,
    property,
    keyframes: [
      { t: 0, v: a },
      { t: 800, v: b },
    ],
  });
  const stops = [
    { at: 0, color: "#ff000080" },
    { at: 100, color: "#0000ff" },
  ];
  return ProjectSchema.parse({
    schemaVersion: 10,
    project: { name: "Effect study", width: 800, height: 600 },
    elements: [
      {
        id: "product",
        name: "Product",
        frame,
        type: "rect",
        style: { backgroundColor: "#1468ef" },
      },
      {
        id: "card",
        name: "Card",
        frame: { ...frame, x: 400 },
        type: "rect",
        style: {
          effects: {
            gradientMix: [
              { angle: 0, stops },
              { angle: 180, stops: [{ at: 20, color: "#00ff00" }, stops[1]] },
            ],
            shadowMix: [
              { x: 0, y: 0, spread: 0, blur: 0, color: "#00000000" },
              { x: 2, y: 8, blur: 20, spread: 2, color: "#12123380" },
            ],
            polygonMix: [
              [
                [0, 0],
                [90, 0],
                [50, 100],
              ],
              [
                [10, 0],
                [100, 0],
                [50, 100],
              ],
            ],
          },
        },
      },
      {
        id: "title",
        name: "Title",
        type: "text",
        content: "Studio",
        frame: { ...frame, y: 300 },
        style: { fontSize: 48 },
      },
      {
        id: "path",
        name: "Line",
        frame: { ...frame, x: 400, y: 300 },
        type: "path",
        viewBox: [0, 0, 400, 300],
        d: "M10 150 L390 150",
        style: { stroke: "#142cda" },
      },
    ],
    timelines: [
      {
        id: "intro",
        name: "Intro",
        trigger: { type: "load" },
        tracks: [
          track("product", "maskRadius", 0, 250),
          {
            ...track("product", "maskX", 40, 50),
            keyframes: [
              { t: 0, v: 40 },
              { t: 400, v: 50 },
              { t: 800, v: 50 },
            ],
          },
          {
            ...track("product", "maskY", 60, 50),
            keyframes: [
              { t: 0, v: 60 },
              { t: 400, v: 50 },
              { t: 800, v: 50 },
            ],
          },
          track("card", "borderRadius", 0, 32),
          track("card", "polygonMix", 0, 1),
          track("card", "gradientMix", 0, 1),
          track("card", "shadowMix", 0, 1),
          track("title", "contrast", 0.5, 1.5),
          track("title", "blur", 8, 0),
          track("title", "wipe", 0, 100),
          track("path", "strokeWidth", 2, 10),
          track("path", "draw", 0, 1),
        ],
      },
    ],
  });
}
