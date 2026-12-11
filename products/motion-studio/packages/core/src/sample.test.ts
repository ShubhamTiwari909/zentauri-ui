import { describe, expect, it } from "vitest";
import { resolveEase } from "./easing";
import { formatHex, mixColor, parseHex } from "./interpolate";
import { PROPERTIES, type AnimatableProperty } from "./properties";
import { projectDuration, sampleProject, sampleTrack } from "./sample";
import { ProjectSchema, SCHEMA_VERSION, type Track } from "./schema";

const track = (property: AnimatableProperty, keyframes: Track["keyframes"]): Track => ({
  id: `t-${property}`,
  target: "box",
  property,
  keyframes,
});

describe("colour interpolation", () => {
  it("parses short, long and alpha hex", () => {
    expect(parseHex("#f0a")).toEqual([255, 0, 170, 255]);
    expect(parseHex("#102030")).toEqual([16, 32, 48, 255]);
    expect(parseHex("#10203080")).toEqual([16, 32, 48, 128]);
  });

  it("formats opaque colours without alpha", () => {
    expect(formatHex([255, 0, 170, 255])).toBe("#ff00aa");
    expect(formatHex([255, 0, 170, 0])).toBe("#ff00aa00");
  });

  it("mixes channel-wise in sRGB, alpha included", () => {
    expect(mixColor("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixColor("#ff000000", "#ff0000ff", 0.5)).toBe("#ff000080");
    expect(mixColor("#16130f", "#ff6a3d", 0)).toBe("#16130f");
    expect(mixColor("#16130f", "#ff6a3d", 1)).toBe("#ff6a3d");
  });
});

describe("sampleTrack", () => {
  const opacity = track("opacity", [
    { t: 200, v: 0 },
    { t: 1200, v: 1 },
  ]);

  it("holds the first value before the first key and the last after the last", () => {
    expect(sampleTrack(opacity, 0)).toBe(0);
    expect(sampleTrack(opacity, 200)).toBe(0);
    expect(sampleTrack(opacity, 1200)).toBe(1);
    expect(sampleTrack(opacity, 5000)).toBe(1);
  });

  it("interpolates linearly when the key has no ease", () => {
    expect(sampleTrack(opacity, 700)).toBeCloseTo(0.5, 10);
  });

  it("applies the ease of the key that starts the segment", () => {
    const eased = track("x", [
      { t: 0, v: 0, ease: "easeOut" },
      { t: 1000, v: 100, ease: "easeIn" },
      { t: 2000, v: 0 },
    ]);
    expect(sampleTrack(eased, 250)).toBeCloseTo(100 * resolveEase("easeOut")(0.25), 10);
    expect(sampleTrack(eased, 1250)).toBeCloseTo(100 - 100 * resolveEase("easeIn")(0.25), 10);
  });

  it("lands exactly on every key", () => {
    const three = track("y", [
      { t: 0, v: 10, ease: [0.16, 1, 0.3, 1] },
      { t: 400, v: -20, ease: "easeInOut" },
      { t: 900, v: 5 },
    ]);
    expect(sampleTrack(three, 0)).toBe(10);
    expect(sampleTrack(three, 400)).toBe(-20);
    expect(sampleTrack(three, 900)).toBe(5);
  });

  it("holds a single-key track", () => {
    expect(sampleTrack(track("rotate", [{ t: 300, v: 45 }]), 0)).toBe(45);
    expect(sampleTrack(track("rotate", [{ t: 300, v: 45 }]), 900)).toBe(45);
  });

  // Every property in the v0 list, through its value kind.
  for (const [property, spec] of Object.entries(PROPERTIES) as [
    AnimatableProperty,
    (typeof PROPERTIES)[AnimatableProperty],
  ][]) {
    it(`samples ${property} (${spec.kind}) at the midpoint`, () => {
      if (spec.kind === "color") {
        const t = track(property, [
          { t: 0, v: "#000000" },
          { t: 100, v: "#ffffff" },
        ]);
        expect(sampleTrack(t, 50)).toBe("#808080");
      } else {
        const t = track(property, [
          { t: 0, v: 0 },
          { t: 100, v: 1 },
        ]);
        expect(sampleTrack(t, 50)).toBeCloseTo(0.5, 10);
      }
    });
  }
});

describe("sampleProject", () => {
  const project = ProjectSchema.parse({
    schemaVersion: SCHEMA_VERSION,
    project: { name: "Two timelines", width: 800, height: 600 },
    elements: [
      { id: "a", name: "A", type: "rect", frame: { x: 0, y: 0, width: 10, height: 10 } },
      { id: "b", name: "B", type: "rect", frame: { x: 0, y: 0, width: 10, height: 10 } },
      { id: "c", name: "C", type: "rect", frame: { x: 0, y: 0, width: 10, height: 10 } },
    ],
    timelines: [
      {
        id: "one",
        name: "One",
        trigger: { type: "load" },
        tracks: [
          {
            id: "a-x",
            target: "a",
            property: "x",
            keyframes: [
              { t: 0, v: 0 },
              { t: 1000, v: 100 },
            ],
          },
        ],
      },
      {
        id: "two",
        name: "Two",
        trigger: { type: "load" },
        tracks: [
          {
            id: "b-o",
            target: "b",
            property: "opacity",
            keyframes: [
              { t: 500, v: 0 },
              { t: 2500, v: 1 },
            ],
          },
        ],
      },
    ],
  });

  it("lasts as long as its longest timeline", () => {
    expect(projectDuration(project)).toBe(2500);
  });

  it("returns values for animated elements only", () => {
    const frame = sampleProject(project, 1000);
    expect(frame.get("a")).toEqual({ x: 100 });
    expect(frame.get("b")?.opacity).toBeCloseTo(0.25, 10);
    expect(frame.has("c")).toBe(false);
  });
});
