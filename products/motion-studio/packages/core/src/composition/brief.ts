import { z } from "zod";
import { FONT_STACK_IDS } from "../render";

const color = z.string().regex(/^#[a-fA-F0-9]{6}$/);
const copy = z
  .string()
  .max(2000)
  .refine((s) => s.trim().length > 0, "Enter visible text.");
const id = z.string().regex(/^[a-z][a-z0-9-]*$/);
const dimension = z.number().int().min(120).max(8192);
export const sceneBriefSchema = z
  .strictObject({
    version: z.literal(1),
    template: z.enum(["hero", "feature-grid", "product-showcase", "cta"]),
    sizes: z
      .array(z.tuple([dimension, dimension]))
      .min(1)
      .max(6),
    roles: z.strictObject({
      title: copy,
      body: copy.optional(),
      action: copy,
      visual: z
        .union([
          z.literal("dashboard"),
          z.strictObject({ imageId: id, alt: copy, aspect: z.number().min(0.25).max(4) }),
        ])
        .optional(),
      features: z.array(copy).min(2).max(6).optional(),
    }),
    brand: z
      .strictObject({
        accent: color.default("#2046d9"),
        foreground: color.default("#14213d"),
        surface: color.default("#ffffff"),
        font: z.enum(FONT_STACK_IDS).default("system"),
        spacing: z.number().int().min(4).max(20).default(8),
        typeScale: z.number().min(0.75).max(2).default(1),
      })
      .prefault({}),
    variants: z.number().int().min(1).max(2).default(1),
    bindings: z
      .record(z.string().regex(/^(surface|title|body|action|visual|feature-[1-6])$/), id)
      .optional(),
    pinned: z.array(id).max(64).default([]),
    relativeTracks: z.array(id).max(100).default([]),
    align: z.enum(["left", "center", "right"]).default("left"),
    distribute: z.boolean().default(false),
  })
  .superRefine(({ template, roles, sizes }, ctx) => {
    if (template === "feature-grid" && !roles.features)
      ctx.addIssue({
        code: "custom",
        path: ["roles", "features"],
        message: "Supply two to six feature labels.",
      });
    if (template !== "feature-grid" && roles.features)
      ctx.addIssue({
        code: "custom",
        path: ["roles", "features"],
        message: "Choose the feature grid to include features.",
      });
    if (template === "product-showcase" && !roles.visual)
      ctx.addIssue({
        code: "custom",
        path: ["roles", "visual"],
        message: "Choose a product visual.",
      });
    if ((template === "cta" || template === "feature-grid") && roles.visual)
      ctx.addIssue({
        code: "custom",
        path: ["roles", "visual"],
        message: "Choose a hero or product showcase for a visual.",
      });
    if (new Set(sizes.map((s) => s.join("x"))).size !== sizes.length)
      ctx.addIssue({ code: "custom", path: ["sizes"], message: "Choose distinct sizes." });
  });
export const sceneOperation = z.strictObject({
  op: z.literal("composeScene"),
  mode: z.enum(["layout", "fit", "analyze"]),
  brief: sceneBriefSchema,
  choice: z.number().int().min(0).max(11).default(0),
  replace: z.boolean().default(false),
});
export type SceneBrief = z.input<typeof sceneBriefSchema>;
export type SceneRequest = z.input<typeof sceneOperation>;
export type TextSpec = {
  text: string;
  width: number;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  fontFamily: (typeof FONT_STACK_IDS)[number];
};
export type SceneMetrics = {
  version: string;
  measure: (spec: TextSpec) => { height: number; width: number };
};

// Offline estimate. Browser review is authoritative for system font fallback.
export const estimatedMetrics: SceneMetrics = {
  version: "estimate-1",
  measure({ text, width, fontSize, lineHeight }) {
    let lines = 0,
      widest = 0;
    for (const paragraph of text.split("\n")) {
      let used = 0;
      lines++;
      for (const token of paragraph.match(
        /[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]|\s|[^\s\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]+/gu,
      ) ?? []) {
        const advance = Array.from(token).reduce(
          (n, c) => n + (c.charCodeAt(0) > 0x2fff ? 1 : /\s/.test(c) ? 0.32 : 0.56) * fontSize,
          0,
        );
        if (used && used + advance > width) {
          lines++;
          used = 0;
        }
        used += advance;
        widest = Math.max(widest, used);
      }
    }
    return { width: widest, height: Math.ceil(lines * fontSize * lineHeight) };
  },
};
