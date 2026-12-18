import { z } from "zod";
import { planOperations, type OperationHandler } from "../operations";
import type { Project, Track } from "../schema";
import { projectDuration } from "../sample";

function profile(
  min: number,
  max: number,
  distance: number,
  overlap: number,
  ease: "easeOut" | "easeInOut",
  focal = 2,
) {
  return {
    version: 1,
    min,
    max,
    distance,
    overlap,
    ease,
    focal,
    reduced: "Resting pose",
    forbidden: ["loop", "flash", "overshoot"],
  } as const;
}
export const styles = {
  minimal: profile(300, 450, 0.015, 0, "easeOut", 1),
  premium: profile(500, 750, 0.035, 0.12, "easeOut"),
  playful: profile(360, 650, 0.075, 0.24, "easeInOut"),
  cinematic: profile(800, 1100, 0.06, 0.18, "easeInOut"),
  technical: profile(280, 470, 0.025, 0.08, "easeOut"),
  editorial: profile(550, 850, 0.03, 0, "easeOut", 1),
  futuristic: profile(350, 560, 0.05, 0.2, "easeOut"),
  organic: profile(650, 950, 0.045, 0.16, "easeInOut"),
};
const name = z.string().regex(/^[a-z][a-z0-9-]{0,29}$/);
const dimension = z.number().int().min(160).max(8192);
export const briefSchema = z
  .strictObject({
    version: z.literal(1),
    intent: z.string().trim().min(1).max(240),
    durationMs: z.number().int().min(1500).max(60000),
    style: z.enum(Object.keys(styles) as [keyof typeof styles, ...(keyof typeof styles)[]]),
    roles: z
      .array(name)
      .min(1)
      .max(8)
      .refine((r) => new Set(r).size === r.length),
    sizes: z
      .array(z.tuple([dimension, dimension]))
      .min(1)
      .max(4),
    outputs: z
      .array(z.string().regex(/^[a-z0-9-]{1,64}$/))
      .min(1)
      .max(6),
    maxVariants: z.number().int().min(1).max(2),
    maxRevisions: z.number().int().min(0).max(2),
  })
  .refine((b) => b.durationMs >= b.roles.length * 1200, "Allow 1200 ms per role");
export type Brief = z.infer<typeof briefSchema>;
export const launch: Brief = {
  version: 1,
  intent: "Introduce a UI kit",
  durationMs: 12000,
  style: "premium",
  roles: ["logo", "dashboard", "feature", "cta"],
  sizes: [
    [1440, 900],
    [375, 812],
  ],
  outputs: ["react-css-waapi-ts", "mp4"],
  maxVariants: 2,
  maxRevisions: 2,
};
export const directionOp = z.strictObject({
  op: z.literal("directMotion"),
  brief: briefSchema,
  variant: z.enum(["rise", "slide"]),
  fits: z.array(name).max(2),
});
export type DirectionOp = z.infer<typeof directionOp>;
export function scenes(b: Brief) {
  const edge = (i: number) =>
    Math.round(
      b.durationMs * (b.roles.length === 4 ? [0, 3, 10, 19, 24][i]! / 24 : i / b.roles.length),
    );
  return b.roles.map((role, i) => ({ role, start: edge(i), end: edge(i + 1) }));
}
export const timelineId = "direction-launch";
export const direct: OperationHandler = (draft, raw, changes) => {
  const parsed = directionOp.safeParse(raw);
  const issue = (code: string, message: string, itemId?: string) => ({
    code,
    message,
    path: "operations.directMotion",
    suggestion: "Use a static unlocked scene with unique role IDs, or start a blank project.",
    ...(itemId && { itemId }),
  });
  if (!parsed.success) return issue("INVALID_DIRECTION", "Check the brief and variant.");
  const { brief: b, variant, fits } = parsed.data;
  if (
    fits.length > b.maxRevisions ||
    fits.some((id) => !b.roles.includes(id)) ||
    new Set(fits).size !== fits.length ||
    (b.maxVariants === 1 && variant === "slide")
  )
    return issue("DIRECTION_BUDGET", "Review the variant and fit budget.");
  if (
    draft.elements.some(
      (e) => e.type === "image" && !/^data:image\/(?:png|jpeg|webp);base64,/.test(e.src),
    )
  )
    return issue("DIRECTION_ASSET", "Embed a local PNG, JPEG or WebP before review.");
  if (
    draft.depth ||
    draft.elements.length > 100 ||
    draft.timelines.flatMap((t) => t.tracks).length > 256 ||
    projectDuration(draft) > b.durationMs ||
    draft.timelines.some((t) => t.id === timelineId || t.playback || t.trigger.type !== "load")
  )
    return issue(
      "DIRECTION_SOURCE",
      "Longer, repeated, interactive or depth scenes need a separate timing review.",
    );
  // Intrinsic frames must fit the stage and every requested viewport.
  const width = Math.min(draft.project.width, ...b.sizes.map(([w]) => w));
  const height = Math.min(draft.project.height, ...b.sizes.map(([, h]) => h));
  const inset = Math.min(width * 0.12, Math.max(24, Math.ceil(styles[b.style].distance * width)));
  const placeholderWidth = width - 2 * inset;
  const p = styles[b.style],
    tracks: Track[] = [];
  const ranges = scenes(b);
  for (const [i, { role, start, end }] of ranges.entries()) {
    let layer = draft.elements.find((e) => e.id === role);
    if (
      layer &&
      (layer.locked ||
        layer.hidden ||
        layer.parentId ||
        layer.behavior ||
        layer.frame.rotation ||
        layer.type === "group" ||
        draft.timelines.some((t) => t.tracks.some((k) => k.target === role)))
    )
      return issue("ROLE_OWNED", "Choose a visible, unanimated top-level layer.", role);
    const before = layer ? { ...layer.frame } : null;
    if (!layer) {
      const h = (height * 0.8) / ranges.length;
      const emphasis = role === "dashboard" ? 1 : role === "feature" ? 0.72 : 0.56;
      const size = Math.max(
        10,
        Math.floor(
          Math.min(width * 0.075 * emphasis, h * 0.54, (placeholderWidth * 0.94) / role.length),
        ),
      );
      layer = {
        id: role,
        type: "text",
        name: "Placeholder · " + role,
        content: role.toUpperCase(),
        frame: {
          x: inset,
          y: Math.round(height * 0.1 + h * i),
          width: placeholderWidth,
          height: h * 0.86,
        },
        style: {
          color: role === "logo" || role === "cta" ? "#335bd6" : "#13233c",
          fontSize: size,
          fontWeight: role === "feature" ? 500 : 700,
        },
      };
      draft.elements.push(layer);
    }
    const axis = variant === "rise" ? "y" : "x";
    const distance = Math.round((axis === "x" ? width : height) * p.distance);
    if (fits.includes(role)) {
      const f = layer.frame;
      const w = Math.min(f.width, width - (axis === "x" ? distance : 0)),
        h = Math.min(f.height, height - (axis === "y" ? distance : 0));
      if (w <= 0 || h <= 0) return issue("NO_FIT", "Use a larger stage.", role);
      layer.frame = {
        ...f,
        width: w,
        height: h,
        x: Math.min(width - w, Math.max(axis === "x" ? distance : 0, f.x)),
        y: Math.max(0, Math.min(height - h - (axis === "y" ? distance : 0), f.y)),
      };
    }
    const duration = Math.min(end - start - 200, variant === "rise" ? p.min : p.max);
    const at = start - (i && variant === "slide" ? Math.round(duration * p.overlap) : 0);
    const track = (property: "opacity" | "x" | "y", from: number, to: number) => {
      const keyframes: Track["keyframes"] = [
        { t: at, v: from, ease: p.ease },
        { t: at + duration, v: to },
      ];
      if (i === ranges.length - 1) keyframes.push({ t: end, v: to });
      tracks.push({ id: "direction-" + role + "-" + property, target: role, property, keyframes });
    };
    track("opacity", 0, layer.style.opacity ?? 1);
    track(axis, axis === "x" ? -distance : distance, 0);
    changes.push({
      timelineId,
      path: "elements." + role,
      before,
      after: { frame: layer.frame, axis, at, duration },
    });
  }
  draft.timelines.push({
    id: timelineId,
    name: "Launch · " + variant,
    trigger: { type: "load" },
    tracks,
    markers: ranges.map(({ start, role }) => ({ id: "cue-" + role, t: start, label: role })),
  });
};
export const planDirection = (source: Project, op: DirectionOp) =>
  planOperations(source, [op], new Map([["directMotion", direct]]));
