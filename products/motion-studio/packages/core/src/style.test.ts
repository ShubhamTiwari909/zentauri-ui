import { describe, expect, it } from "vitest";
import { ElementSchema } from "./schema";
import { staticCss } from "./style";
import { resolveForPlayback } from "./tree";
import { ProjectSchema, SCHEMA_VERSION } from "./schema";

const css = (input: unknown) => Object.fromEntries(staticCss(ElementSchema.parse(input)));
const frame = { x: 10, y: 20, width: 200, height: 100 };

describe("staticCss", () => {
  it("positions every element in its frame with border-box sizing", () => {
    expect(css({ id: "a", name: "A", type: "rect", frame })).toMatchObject({
      position: "absolute",
      left: "10px",
      top: "20px",
      width: "200px",
      height: "100px",
      "box-sizing": "border-box",
    });
  });

  it("draws a gradient over the fill, a border, per-corner radius and layered shadows", () => {
    const out = css({
      id: "a",
      name: "A",
      type: "rect",
      frame,
      style: {
        backgroundColor: "#ffffff",
        gradient: {
          type: "linear",
          angle: 90,
          stops: [
            { color: "#ff0000", at: 0 },
            { color: "#0000ff", at: 1 },
          ],
        },
        borderWidth: 2,
        borderStyle: "dashed",
        borderColor: "#111111",
        borderRadius: [4, 8, 12, 16],
        shadows: [
          { x: 0, y: 4, blur: 12, spread: -2, color: "#00000040" },
          { x: 0, y: 0, blur: 0, spread: 1, color: "#ffffff", inset: true },
        ],
      },
    });
    expect(out["background-color"]).toBe("#ffffff");
    expect(out["background-image"]).toBe("linear-gradient(90deg, #ff0000 0%, #0000ff 100%)");
    expect(out.border).toBe("2px dashed #111111");
    expect(out["border-radius"]).toBe("4px 8px 12px 16px");
    expect(out["box-shadow"]).toBe("0 4px 12px -2px #00000040, inset 0 0 0 1px #ffffff");
  });

  it("sets typography on text, with text-shadow instead of box-shadow", () => {
    const out = css({
      id: "t",
      name: "T",
      type: "text",
      content: "Hi\nthere",
      frame,
      style: {
        fontFamily: "serif",
        fontSize: 32,
        fontWeight: 600,
        letterSpacing: -0.02,
        lineHeight: 1.3,
        textAlign: "center",
        shadows: [{ x: 0, y: 2, blur: 4, color: "#000000" }],
      },
    });
    expect(out["font-family"]).toContain("Charter");
    expect(out["letter-spacing"]).toBe("-0.02em");
    expect(out["line-height"]).toBe("1.3");
    expect(out["text-align"]).toBe("center");
    expect(out["white-space"]).toBe("pre-wrap");
    expect(out["text-shadow"]).toBe("0 2px 4px #000000");
    expect(out["box-shadow"]).toBeUndefined();
  });

  it("draws nothing for a group beyond its frame", () => {
    expect(
      Object.keys(
        css({ id: "g", name: "G", type: "group", frame, style: { backgroundColor: "#ff0000" } }),
      ),
    ).toEqual(["position", "left", "top", "width", "height", "box-sizing"]);
  });
});

describe("groups and rotation in the schema", () => {
  const base = {
    schemaVersion: SCHEMA_VERSION,
    project: { name: "G", width: 800, height: 600 },
    timelines: [{ id: "main", name: "Main", trigger: { type: "load" }, tracks: [], markers: [] }],
  };

  it("accepts nested groups and rejects a parent that isn't a group, or a loop", () => {
    const group = { id: "g", name: "G", type: "group", frame };
    const ok = ProjectSchema.safeParse({
      ...base,
      elements: [
        group,
        { id: "inner", name: "Inner", type: "group", frame, parentId: "g" },
        { id: "b", name: "B", type: "rect", frame, parentId: "inner" },
      ],
    });
    expect(ok.success).toBe(true);
    const notGroup = ProjectSchema.safeParse({
      ...base,
      elements: [
        { id: "a", name: "A", type: "rect", frame },
        { id: "b", name: "B", type: "rect", frame, parentId: "a" },
      ],
    });
    expect(notGroup.success).toBe(false);
    const loop = ProjectSchema.safeParse({
      ...base,
      elements: [
        { id: "g1", name: "G1", type: "group", frame, parentId: "g2" },
        { id: "g2", name: "G2", type: "group", frame, parentId: "g1" },
      ],
    });
    expect(loop.success).toBe(false);
  });

  it("folds static rotation into rotate tracks for playback", () => {
    const project = ProjectSchema.parse({
      ...base,
      elements: [
        { id: "spun", name: "Spun", type: "rect", frame: { ...frame, rotation: 15 } },
        { id: "both", name: "Both", type: "rect", frame: { ...frame, rotation: -10 } },
        { id: "plain", name: "Plain", type: "rect", frame },
      ],
      timelines: [
        {
          ...base.timelines[0],
          tracks: [
            {
              id: "both-r",
              target: "both",
              property: "rotate",
              keyframes: [
                { t: 0, v: 0 },
                { t: 500, v: 90 },
              ],
            },
          ],
        },
      ],
    });
    const resolved = resolveForPlayback(project);
    const tracks = resolved.timelines[0]!.tracks;
    expect(tracks.find((t) => t.id === "both-r")!.keyframes.map((k) => k.v)).toEqual([-10, 80]);
    expect(tracks.find((t) => t.target === "spun")!.keyframes).toEqual([{ t: 0, v: 15 }]);
    expect(resolved.elements.every((element) => !element.frame.rotation)).toBe(true);
    expect(resolveForPlayback(ProjectSchema.parse({ ...base, elements: [] }))).toEqual(
      ProjectSchema.parse({ ...base, elements: [] }),
    );
  });
});
