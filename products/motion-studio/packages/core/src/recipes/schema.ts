import { z } from "zod";
import { EaseSchema } from "../schema";

const label = z.string().trim().min(1).max(100);
const slug = z
  .string()
  .max(64)
  .regex(/^[a-z][a-z0-9-]*$/);
const identity = {
  formatVersion: z.literal(1),
  id: z
    .string()
    .max(100)
    .regex(/^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/),
  version: z
    .string()
    .max(32)
    .regex(/^\d+\.\d+\.\d+$/),
};
const duration = z.number().int().min(1).max(60000);
const distance = z.number().min(0).max(2000);
const token = z.discriminatedUnion("unit", [
  z.strictObject({ unit: z.literal("ms"), value: duration }),
  z.strictObject({ unit: z.literal("px"), value: distance }),
  z.strictObject({ unit: z.literal("ease"), value: EaseSchema }),
]);
const bounded = <T extends z.ZodType>(schema: T) =>
  z.record(slug, schema).refine((record) => Object.keys(record).length <= 64, "At most 64 entries");
export const TokenPackSchema = z.strictObject({ ...identity, tokens: bounded(token) });
export type TokenPack = z.infer<typeof TokenPackSchema>;
const key = z.strictObject({
  t: z.number().int().min(0).max(60000),
  // Position offsets are pixels. Opacity is a multiplier of the resting opacity.
  value: z.number().min(-10000).max(10000),
  distance: z.enum(["add", "subtract"]).optional(),
  ease: z.union([EaseSchema, z.literal("parameter")]).optional(),
});
export const RecipeSchema = z
  .strictObject({
    ...identity,
    name: label,
    description: z.string().trim().min(1).max(400),
    category: label,
    tags: z.array(label).max(16),
    owner: label,
    license: label,
    preview: label,
    dependencies: z.array(z.never()).max(0),
    reducedMotion: z.literal("rest"),
    slots: z.tuple([
      z.strictObject({
        name: slug,
        count: z.enum(["one", "oneOrMore"]),
        kinds: z
          .array(z.enum(["rect", "group", "text", "image", "ellipse", "path"]))
          .min(1)
          .max(6),
      }),
    ]),
    trigger: z.enum(["load", "hover", "click", "scroll"]),
    split: z.enum(["word", "line", "letter"]).optional(),
    parameters: z.strictObject({
      durationMs: duration,
      eachMs: z.number().int().min(1).max(5000).optional(),
      distancePx: distance.optional(),
      ease: EaseSchema.optional(),
    }),
    tracks: z
      .array(
        z.strictObject({
          property: z.enum(["x", "y", "opacity", "blur", "draw", "scale", "rotate"]),
          keys: z.array(key).min(1).max(100),
        }),
      )
      .min(1)
      .max(3),
  })
  .superRefine((r, ctx) => {
    const problem = (message: string, ...path: (string | number)[]) =>
      ctx.addIssue({ code: "custom", message, path });
    const slot = r.slots[0];
    if (r.trigger !== "load" && slot.count !== "one")
      problem("Interactive playback needs one target", "slots");
    if (
      r.split &&
      (slot.kinds.some((k) => k !== "text") || !r.parameters.eachMs || slot.count !== "one")
    )
      problem("Bind one text layer and specify eachMs", "split");
    const seen = new Set<string>();
    r.tracks.forEach(({ property, keys }, i) => {
      if (seen.has(property)) problem("Duplicate property", "tracks", i, "property");
      seen.add(property);
      if (property === "draw" && slot.kinds.some((k) => k !== "path"))
        problem("Draw requires paths", "slots");
      keys.forEach((k, j) => {
        const path = ["tracks", i, "keys", j];
        if (k.t > r.parameters.durationMs || (j && keys[j - 1]!.t >= k.t))
          problem("Keys must increase within durationMs", ...path, "t");
        if (k.distance && (!["x", "y"].includes(property) || r.parameters.distancePx === undefined))
          problem("Expected a position and distancePx", ...path, "distance");
        if (k.ease === "parameter" && !r.parameters.ease)
          problem("Missing ease parameter", ...path, "ease");
        if (
          (["opacity", "scale", "blur", "draw"].includes(property) && k.value < 0) ||
          (property === "blur" && k.value > 200) ||
          (property === "draw" && k.value > 1)
        )
          problem("Value outside property range", ...path, "value");
      });
    });
  });
export type Recipe = z.infer<typeof RecipeSchema>;
const param = z.union([z.number(), EaseSchema, z.strictObject({ token: slug })]);
export const RecipeInputSchema = z.strictObject({
  bindings: z.record(slug, z.array(slug).min(1).max(64)),
  params: z
    .strictObject({
      durationMs: param.optional(),
      distancePx: param.optional(),
      eachMs: param.optional(),
      ease: param.optional(),
    })
    .optional(),
  pack: TokenPackSchema.optional(),
  conflicts: z.record(z.string().max(256), z.enum(["skip", "replace"])).optional(),
});
export type RecipeInput = z.infer<typeof RecipeInputSchema>;

export function resolveParameters(recipe: Recipe, input: RecipeInput) {
  const values = { ...recipe.parameters };
  for (const [key, raw] of Object.entries(input.params ?? {})) {
    if (!Object.hasOwn(values, key)) throw Error("Unknown parameter " + key);
    const unit = key === "ease" ? "ease" : key === "distancePx" ? "px" : "ms";
    let value: unknown = raw;
    if (typeof raw === "object" && "token" in raw) {
      const entry = input.pack?.tokens[raw.token];
      if (!entry || entry.unit !== unit)
        throw Error(key + " requires a " + unit + " token. Check " + raw.token + ".");
      value = entry.value;
    }
    const parsed = RecipeSchema.shape.parameters.shape[key as keyof typeof values].safeParse(value);
    if (!parsed.success) throw Error(key + " · " + parsed.error.issues[0]!.message);
    Object.assign(values, { [key]: parsed.data });
  }
  return values;
}
