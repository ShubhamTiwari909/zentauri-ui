import { z } from "zod";
import { EaseSchema, type Track, type Project } from "../schema";
import { coverRadius } from "./geometry";
import { isLocked } from "../visibility";
import type { OperationChange, OperationIssue } from "../operations";
const pct = z.number().min(0).max(100);
const radius = z.number().min(0).max(100000);
export const effectNames = [
  "circleReveal",
  "glassReveal",
  "imageWipe",
  "spotlight",
  "gradientText",
  "strokeDraw",
  "liftShadow",
  "polygonReveal",
] as const;
export const ApplyEffectSchema = z.strictObject({
  op: z.literal("applyEffect"),
  timelineId: z.string(),
  target: z.string(),
  effect: z.enum(effectNames),
  durationMs: z.number().int().positive().max(60000),
  startMs: z.number().int().min(0).max(3540000).default(0),
  ease: EaseSchema.default("linear"),
  centerPct: z.tuple([pct, pct]).optional(),
  radiusPx: z.tuple([radius, radius]).optional(),
});
export function applyEffect(
  project: Project,
  op: z.infer<typeof ApplyEffectSchema>,
  changes: OperationChange[],
): OperationIssue | undefined {
  const { target, timelineId, effect, startMs, durationMs, ease } = op;
  const timeline = project.timelines.find((t) => t.id === timelineId)!;
  const el = project.elements.find((e) => e.id === target);
  const issue = (message: string, code = "INVALID_EFFECT") => ({
    message,
    code,
    timelineId,
    path: "elements/" + target,
    suggestion: "Choose a compatible unlocked layer with unowned properties.",
  });
  if (!el) return issue("Missing layer " + target, "UNKNOWN_TARGET");
  if (isLocked(project, target))
    return issue("Unlock " + target + " and its ancestors", "LOCKED_LAYER");
  if (
    (op.centerPct || op.radiusPx) &&
    !["circleReveal", "glassReveal", "spotlight"].includes(effect)
  )
    return issue("Center and radius apply only to circle masks");
  const before = el.style.effects;
  const used = new Set(project.timelines.flatMap((t) => t.tracks.map((k) => k.id)));
  const add = (property: Track["property"], from: number, to: number) => {
    const prefix = target + "-" + property.toLowerCase();
    let id = prefix;
    for (let n = 2; used.has(id); n++) id = prefix + "-" + n;
    used.add(id);
    const track: Track = {
      id,
      target,
      property,
      keyframes: [
        { t: startMs, v: from, ease },
        { t: startMs + durationMs, v: to },
      ],
    };
    timeline.tracks.push(track);
    changes.push({
      timelineId,
      trackId: id,
      path: timelineId + "/" + id,
      before: null,
      after: track,
    });
  };
  switch (effect) {
    case "circleReveal":
    case "glassReveal":
    case "spotlight": {
      const [x, y] = op.centerPct ?? [50, 50];
      const end = coverRadius(el.frame.width, el.frame.height, [x, y]);
      const [first, last] =
        op.radiusPx ?? (effect === "spotlight" ? [end * 0.35, end * 0.35] : [0, end]);
      add("maskRadius", first, last);
      if (x !== 50 || effect === "spotlight") add("maskX", effect === "spotlight" ? 0 : x, x);
      if (y !== 50) add("maskY", y, y);
      if (effect === "glassReveal") {
        add("blur", 16, 0);
        add("contrast", 0.65, 1);
      }
      break;
    }
    case "imageWipe":
      add("wipe", 0, 100);
      break;
    case "strokeDraw":
      add("draw", 0, 1);
      break;
    case "polygonReveal":
      el.style.effects = {
        ...before,
        polygonMix: before?.polygonMix ?? [
          [
            [0, 0],
            [0, 0],
            [0, 100],
            [0, 100],
          ],
          [
            [0, 0],
            [100, 0],
            [100, 100],
            [0, 100],
          ],
        ],
      };
      add("polygonMix", 0, 1);
      break;
    case "gradientText":
      if (el.type !== "text") return issue("Choose a text layer");
      el.style.effects = {
        ...before,
        gradientText: true,
        gradientMix: before?.gradientMix ?? [
          {
            angle: 90,
            stops: [
              { at: 0, color: "#2446ca" },
              { at: 100, color: "#862fb1" },
            ],
          },
          {
            angle: 180,
            stops: [
              { at: 0, color: "#007c71" },
              { at: 100, color: "#2446ca" },
            ],
          },
        ],
      };
      add("gradientMix", 0, 1);
      break;
    case "liftShadow":
      el.style.effects = {
        ...before,
        shadowMix: before?.shadowMix ?? [
          { x: 0, y: 1, blur: 3, spread: 0, color: "#15244a14" },
          { x: 0, y: 12, blur: 28, spread: 0, color: "#15244a55" },
        ],
      };
      add("shadowMix", 0, 1);
      break;
  }
  if (before !== el.style.effects)
    changes.push({
      timelineId,
      path: "elements/" + target + "/style/effects",
      before: before ?? null,
      after: el.style.effects,
    });
}
