import { expect, it } from "vitest";
import { loadProject, SCHEMA_VERSION } from "@motion-studio/core";
import { mediaClock, mediaSource, type MediaPlan } from "./index";

const plan = (over: Partial<MediaPlan>): MediaPlan => ({
  version: 1,
  rangeMs: [0, 12000],
  fps: { num: 30, den: 1 },
  width: 1280,
  height: 800,
  format: "webm",
  alpha: false,
  ...over,
});

it("explains the pixel budget with the numbers and what would fit", () => {
  expect(() => mediaClock(plan({}))).toThrow(
    /1280 × 800 × 360 frames is 369 million, and this size allows at most 146 frames/,
  );
  expect(mediaClock(plan({ width: 640, height: 400 })).count).toBe(360);
});

it("names the behavior and trigger timeline that block a media export", () => {
  const result = loadProject({
    schemaVersion: SCHEMA_VERSION,
    project: { name: "Interactive", width: 400, height: 200 },
    elements: [
      {
        id: "cta",
        name: "CTA",
        type: "rect",
        frame: { x: 20, y: 20, width: 120, height: 40 },
        style: {},
        behavior: { version: 1, preset: "magnetic" },
      },
      {
        id: "card",
        name: "Card",
        type: "rect",
        frame: { x: 200, y: 20, width: 120, height: 80 },
        style: {},
      },
    ],
    timelines: [
      {
        id: "hover-lift",
        name: "Hover",
        trigger: { type: "hover", target: "card" },
        tracks: [
          {
            id: "card-opacity",
            target: "card",
            property: "opacity",
            keyframes: [
              { t: 0, v: 1 },
              { t: 200, v: 0.8 },
            ],
          },
        ],
      },
    ],
  });
  if (!result.ok) throw result.error;
  expect(() => mediaSource(result.project)).toThrow(
    /hover-lift trigger timelines.*remove the behavior from cta with setBehavior null/s,
  );
});
