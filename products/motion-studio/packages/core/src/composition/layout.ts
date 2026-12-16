import { loadProject } from "../migrate";
import type { Project, MotionElement } from "../schema";
import type { sceneBriefSchema, SceneMetrics } from "./brief";
import type { z } from "zod";

type Brief = z.output<typeof sceneBriefSchema>;
export function layout(
  brief: Brief,
  size: [number, number],
  variant: number,
  metrics: SceneMetrics,
  source?: Project,
) {
  const [width, height] = size;
  const { brand, roles, template } = brief;
  const gap = brand.spacing * 4;
  const gutter = width >= 960 ? 80 : width >= 600 ? 40 : 20;
  const inner = width - gutter * 2;
  const paired = !!roles.visual && width >= 960 && inner - gap >= 640;
  const columns = paired ? 2 : 1;
  const column = (inner - gap * (columns - 1)) / columns;
  const textX = gutter + (paired && variant === 1 ? column + gap : 0);
  const visualX = gutter + (paired && variant === 0 ? column + gap : 0);
  const scale = brand.typeScale;
  const elements: MotionElement[] = [];
  const roleMap: Record<string, string> = {};
  const frame = (x: number, y: number, w: number, h: number) => ({ x, y, width: w, height: h });
  function add(role: string, layer: MotionElement) {
    elements.push(layer);
    roleMap[role] = layer.id;
  }
  add("surface", {
    id: "scene-surface",
    type: "rect",
    name: "Surface",
    frame: frame(0, 0, width, height),
    style: { backgroundColor: brand.surface },
  });
  const text = (role: string, content: string, w: number, px: number, strong = false) => {
    const spec = {
      text: content,
      width: w,
      fontFamily: brand.font,
      fontSize: Math.round(px * scale),
      fontWeight: strong ? 700 : 400,
      lineHeight: strong ? 1.15 : 1.45,
    };
    const measured = metrics.measure(spec);
    const action = role === "action",
      tile = role.startsWith("feature");
    const h = Math.max(
      action ? 48 : tile ? 96 : 1,
      Math.ceil(measured.height) + (action || tile ? brand.spacing * 3 : 0),
    );
    const layer: MotionElement = {
      type: "text",
      id: "scene-" + role,
      name: role[0]!.toUpperCase() + role.slice(1),
      content,
      frame: frame(textX, 0, w, h),
      style: {
        fontFamily: spec.fontFamily,
        fontSize: spec.fontSize,
        fontWeight: spec.fontWeight,
        lineHeight: spec.lineHeight,
        color: action ? "#ffffff" : brand.foreground,
        textAlign: action || tile ? "center" : brief.align,
        ...(action || tile
          ? {
              verticalAlign: "middle" as const,
              borderRadius: brand.spacing * 1.5,
              backgroundColor: action ? brand.accent : brand.surface,
              ...(tile ? { borderColor: brand.accent, borderWidth: 1 } : {}),
            }
          : {}),
      },
    };
    add(role, layer);
    return layer;
  };
  const title = text(
    "title",
    roles.title,
    column,
    width >= 960 ? 64 : width >= 600 ? 48 : 36,
    true,
  );
  const rows: MotionElement[][] = [[title]];
  if (roles.body) rows.push([text("body", roles.body, column, width >= 600 ? 22 : 18)]);
  const tiles = roles.features;
  const spans = tiles
    ? Math.max(1, Math.min(tiles.length, variant ? 2 : 3, Math.floor((inner + gap) / (240 + gap))))
    : 1;
  if (tiles) {
    const w = (inner - gap * (spans - 1)) / spans;
    for (let i = 0; i < tiles.length; i++) {
      if (i % spans === 0) rows.push([]);
      const layer = text("feature-" + (i + 1), tiles[i]!, w, 20, true);
      layer.frame.x = gutter + (i % spans) * (w + gap);
      rows.at(-1)!.push(layer);
    }
  }
  const action = text("action", roles.action, Math.min(column, Math.round(224 * scale)), 18, true);
  action.frame.x +=
    (column - action.frame.width) *
    (brief.align === "center" ? 0.5 : brief.align === "right" ? 1 : 0);
  rows.push([action]);
  const visual = roles.visual;
  const aspect = visual && typeof visual === "object" ? visual.aspect : 1.6;
  const vw = Math.min(column, height * 0.6 * aspect),
    vh = vw / aspect;
  const total = rows.reduce((n, row) => n + Math.max(...row.map((l) => l.frame.height)), 0);
  const visualSpace = visual && !paired ? vh + gap : 0;
  const spacing = brief.distribute
    ? Math.max(brand.spacing * 2, (height - 2 * gutter - total - visualSpace) / (rows.length - 1))
    : brand.spacing * (variant && !paired ? 3 : 2);
  const block = total + spacing * (rows.length - 1) + visualSpace;
  let y = Math.max(gutter, (height - block) / 2);
  for (const row of rows) {
    for (const layer of row) layer.frame.y = y;
    y += Math.max(...row.map((l) => l.frame.height)) + spacing;
  }
  if (visual) {
    const box = frame(
      visualX + (column - vw) / 2,
      paired ? (height - vh) / 2 : y - spacing + gap,
      vw,
      vh,
    );
    if (typeof visual === "object") {
      const asset = source?.elements.find((el) => el.id === visual.imageId);
      if (
        asset?.type !== "image" ||
        !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(asset.src)
      )
        throw Error("Choose an embedded PNG, JPEG, WebP or GIF image layer for visual.");
      add("visual", {
        id: "scene-visual",
        name: "Product",
        type: "image",
        src: asset.src,
        alt: visual.alt,
        frame: box,
        style: { objectFit: "contain" },
      });
    } else {
      add("visual", {
        id: "scene-visual",
        name: "Dashboard",
        type: "group",
        frame: box,
        style: {},
      });
      function panel(
        id: string,
        x: number,
        y: number,
        w: number,
        h: number,
        color: string,
        opacity = 1,
      ) {
        elements.push({
          id: "scene-" + id,
          parentId: "scene-visual",
          type: "rect",
          name: id,
          frame: frame(x * vw, y * vh, w * vw, h * vh),
          style: {
            backgroundColor: color,
            borderRadius: Math.min(brand.spacing, (w * vw) / 2),
            opacity,
          },
        });
      }
      panel("panel", 0, 0, 1, 1, brand.accent, 0.12);
      panel("header", 0.07, 0.1, 0.4, 0.06, brand.foreground);
      panel("chart", 0.07, 0.25, 0.86, 0.65, brand.surface);
      [0.22, 0.31, 0.18, 0.39, 0.29, 0.47, 0.53].forEach((h, i) =>
        panel("bar-" + i, 0.12 + i * 0.112, 0.84 - h, 0.075, h, brand.accent, 0.52 + i * 0.08),
      );
    }
  }
  // All generated primitives are representable in the original v8 format.
  const legacy = {
    schemaVersion: 8,
    project: {
      name: template + " · " + width + " × " + height + " · " + (variant + 1),
      width,
      height,
    },
    elements,
    timelines: [],
  };
  const result = loadProject(legacy);
  if (!result.ok) throw result.error;
  return {
    project: result.project,
    roleMap,
    rules: { gutter, column, columns, gap, spans, spacing, align: brief.align },
    legacy,
  };
}
