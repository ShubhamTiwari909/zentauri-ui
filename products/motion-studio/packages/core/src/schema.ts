import { DepthSchema, depthIssues } from "./depth";
import { BehaviorSchema } from "./behavior";
import { EffectStyleSchema, isEffect, supportsEffect, clipOwner } from "./effects";
import { PlaybackSchema, sequenceDuration } from "./timing/clock";
import { lastDelay } from "./timing/align";
import { z } from "zod";
import { pathTemplate } from "./interpolate";
import { ANIMATABLE_PROPERTIES, PROPERTIES } from "./properties";
import { FONT_STACK_IDS } from "./render";
import { staggerChildren } from "./split";

/** Current schema version. Bump only with a migration in migrate.ts. */
export const SCHEMA_VERSION = 11;

const id = z
  .string()
  .regex(/^[a-z][a-z0-9-]*$/, "ids are lowercase kebab-case and start with a letter");

/** v0 accepts hex colours only: #rgb, #rrggbb or #rrggbbaa. Interpolated in sRGB. */
export const ColorSchema = z
  .string()
  .regex(
    /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/,
    "colours are hex: #rgb, #rrggbb or #rrggbbaa",
  );

const unitInterval = z.number().min(0).max(1);

/**
 * A damped spring (schema v4), in Motion's terms. The segment follows the spring's motion in
 * real time from its start key toward its end key, and lands on the end key when the segment
 * ends. A segment shorter than the spring's settle time cuts the last of the settle short.
 */
export const SpringSchema = z.strictObject({
  type: z.literal("spring"),
  stiffness: z.number().min(1).max(1000),
  damping: z.number().min(1).max(200),
  mass: z.number().min(0.1).max(20),
});

/**
 * Easing for the segment that STARTS at a keyframe (matches CSS keyframes and Motion's ease[]).
 * A preset name, cubic-bezier control points [x1, y1, x2, y2] with x in [0, 1], or a spring.
 */
export const EaseSchema = z.union([
  z.enum(["linear", "easeIn", "easeOut", "easeInOut"]),
  z.tuple([unitInterval, z.number(), unitInterval, z.number()]),
  SpringSchema,
]);

/** SVG path data, the value of a `shape` key (schema v5). */
const PathDataSchema = z
  .string()
  .max(200_000)
  .regex(/^\s*[Mm][MmZzLlHhVvCcSsQqTtAa0-9eE\s,.+-]*$/, "path data starts with M");

export const KeyframeSchema = z.strictObject({
  /** Integer milliseconds from the start of the timeline. */
  t: z.number().int().nonnegative(),
  v: z.union([z.number(), ColorSchema, PathDataSchema]),
  ease: EaseSchema.optional(),
});

/**
 * Stagger (schema v4): a track on a group animates each of the group's children instead of the
 * group, child i delayed by `each` × its distance from the origin child (Motion's definition).
 */
export const StaggerSchema = z.strictObject({
  /** Milliseconds between neighbouring children. */
  each: z.number().int().min(1).max(5000),
  from: z.enum(["first", "last", "center"]),
  /** On a text layer: animate its letters or words (schema v6), or its lines (schema v7), in turn. */
  by: z.enum(["letter", "word", "line"]).optional(),
});

/** What split text can animate: the pieces are inline boxes, so no fill, drawing or shape. */
const SPLIT_PROPERTIES = new Set([
  "opacity",
  "x",
  "y",
  "scale",
  "rotate",
  "blur",
  "brightness",
  "saturate",
  "grayscale",
]);

export const TrackSchema = z.strictObject({
  id,
  target: id,
  property: z.enum(ANIMATABLE_PROPERTIES),
  keyframes: z.array(KeyframeSchema).min(1),
  stagger: StaggerSchema.optional(),
  /** For an `along` track (schema v6): the path layer to follow, and whether to turn with it. */
  path: z.strictObject({ target: id, orient: z.boolean().default(false) }).optional(),
});

/**
 * When a timeline plays. Load timelines start together, when the page loads. Hover plays
 * forward when the pointer enters the target and reverses when it leaves. Click toggles between
 * playing forward and reversing, or restarts on every click (schema v4).
 */
/**
 * A point where a scroll timeline starts or ends (schema v5): [target, viewport]. The timeline is
 * at that end when the point `target` of the way down the target layer (0 its top, 1 its
 * bottom) meets the line `viewport` of the way down the window. [0, 1]: its top meets the
 * window's bottom.
 */
const ScrollPointSchema = z.tuple([unitInterval, unitInterval]);

export const TriggerSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("load") }),
  z.strictObject({ type: z.literal("hover"), target: id }),
  z.strictObject({
    type: z.literal("click"),
    target: id,
    action: z.enum(["toggle", "restart"]).default("toggle"),
  }),
  /** Scroll (schema v5): the timeline's progress follows the page's scroll from start to end. */
  z.strictObject({
    type: z.literal("scroll"),
    target: id,
    start: ScrollPointSchema.default([0, 1]),
    end: ScrollPointSchema.default([1, 0]),
  }),
  /**
   * In view (schema v5): plays while any part of the target is inside the window, less `inset`
   * (a fraction of the window's height) at the top and bottom, and reverses when it leaves.
   * `once` plays it the first time only.
   */
  z.strictObject({
    type: z.literal("view"),
    target: id,
    inset: z.number().min(0).max(0.45).default(0.2),
    once: z.boolean().default(false),
  }),
  /**
   * Pinned scroll (schema v5): the whole animation sticks at the top of the window for `length`
   * windows' worth of scroll, and the timeline plays across them. At most one per project, and
   * not alongside scroll or in-view timelines (layers inside a pinned section don't move with
   * the scroll, so engines would measure them differently).
   */
  z.strictObject({ type: z.literal("pin"), length: z.number().min(0.5).max(10).default(2) }),
]);

/** A named point in time on a timeline (schema v2). Exports carry markers as engine labels. */
export const MarkerSchema = z.strictObject({
  id,
  t: z.number().int().nonnegative(),
  label: z.string().trim().min(1).max(40),
});

export const TimelineSchema = z.strictObject({
  id,
  name: z.string().min(1),
  trigger: TriggerSchema,
  playback: PlaybackSchema.optional(),
  tracks: z.array(TrackSchema),
  markers: z.array(MarkerSchema).default([]),
});

const FrameSchema = z.strictObject({
  /** Inside a group, x and y are relative to the group's top-left corner. */
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  /** Static rotation in degrees, around the centre (schema v3). A rotate track adds to it. */
  rotation: z.number().min(-360).max(360).optional(),
});

const GradientSchema = z.strictObject({
  type: z.enum(["linear", "radial"]),
  /** Degrees, CSS convention: 0 points up, 90 to the right. Linear only. */
  angle: z.number().min(0).max(360).default(180),
  stops: z
    .array(z.strictObject({ color: ColorSchema, at: unitInterval }))
    .min(2)
    .max(8),
});

const ShadowSchema = z.strictObject({
  x: z.number(),
  y: z.number(),
  blur: z.number().nonnegative(),
  spread: z.number().default(0),
  color: ColorSchema,
  inset: z.boolean().optional(),
});

/** CSS filters (schema v6), applied in this order. Each one is left out when unset. */
const FilterSchema = z.strictObject({
  /** Blur radius in px. */
  blur: z.number().min(0).max(200).optional(),
  /** 1 is unchanged; 0 is black, 2 twice as bright. */
  brightness: z.number().min(0).max(3).optional(),
  contrast: z.number().min(0).max(3).optional(),
  /** 1 is unchanged; 0 is grey, 2 twice as vivid. */
  saturate: z.number().min(0).max(3).optional(),
  /** 0 is unchanged, 1 fully grey. */
  grayscale: unitInterval.optional(),
});

/** How a layer's colours mix with what's behind it (schema v6), as CSS mix-blend-mode. */
export const BLEND_MODES = [
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "hard-light",
  "soft-light",
  "difference",
  "exclusion",
  "hue",
  "saturation",
  "color",
  "luminosity",
] as const;

const borderWidth = z.number().nonnegative().max(64);

const BaseStyleSchema = z.strictObject({
  effects: EffectStyleSchema.optional(),
  backgroundColor: ColorSchema.optional(),
  color: ColorSchema.optional(),
  /** One radius, or per corner: top-left, top-right, bottom-right, bottom-left. */
  borderRadius: z
    .union([
      z.number().nonnegative(),
      z.tuple([
        z.number().nonnegative(),
        z.number().nonnegative(),
        z.number().nonnegative(),
        z.number().nonnegative(),
      ]),
    ])
    .optional(),
  opacity: unitInterval.optional(),
  fontSize: z.number().positive().optional(),
  fontWeight: z.number().int().min(100).max(900).optional(),
  /* Schema v3: typography, borders, gradients and shadows. These are static, not animatable. */
  fontFamily: z.enum(FONT_STACK_IDS).optional(),
  /** In em, so it scales with the font size. */
  letterSpacing: z.number().min(-0.2).max(1).optional(),
  /** Unitless multiple of the font size. */
  lineHeight: z.number().min(0.5).max(4).optional(),
  textAlign: z.enum(["left", "center", "right"]).optional(),
  /** One width, or per side (schema v6): top, right, bottom, left. */
  borderWidth: z
    .union([borderWidth, z.tuple([borderWidth, borderWidth, borderWidth, borderWidth])])
    .optional(),
  /** One colour, or per side (schema v6): top, right, bottom, left. */
  borderColor: z
    .union([ColorSchema, z.tuple([ColorSchema, ColorSchema, ColorSchema, ColorSchema])])
    .optional(),
  borderStyle: z.enum(["solid", "dashed", "dotted"]).optional(),
  /** Drawn over the fill colour. */
  gradient: GradientSchema.optional(),
  shadows: z.array(ShadowSchema).max(4).optional(),
  /* Schema v5: a path's stroke and fill. Paths only. */
  stroke: ColorSchema.optional(),
  strokeWidth: z.number().nonnegative().max(200).optional(),
  strokeLinecap: z.enum(["butt", "round", "square"]).optional(),
  fill: ColorSchema.optional(),
  /* Schema v6: text styling, image fit, effects and outlines. */
  fontStyle: z.enum(["normal", "italic"]).optional(),
  textDecoration: z.enum(["underline", "line-through"]).optional(),
  textTransform: z.enum(["uppercase", "lowercase", "capitalize"]).optional(),
  /** Where text sits in its box, top to bottom. Text only. */
  verticalAlign: z.enum(["top", "middle", "bottom"]).optional(),
  /** Space between a text layer's box and its text, in px. Text only. */
  padding: z.number().nonnegative().max(400).optional(),
  /** How an image fills its box. Images only; cover when unset. */
  objectFit: z.enum(["cover", "contain", "fill"]).optional(),
  /** The point of an image kept in view: 0 to 1 across, then down. Images only. */
  objectPosition: z.tuple([unitInterval, unitInterval]).optional(),
  filter: FilterSchema.optional(),
  /** Blurs what's behind the layer, in px: frosted glass under a translucent fill. */
  backdropBlur: z.number().nonnegative().max(200).optional(),
  blendMode: z.enum(BLEND_MODES).optional(),
  /** A line outside the border, `offset` px away from it. */
  outline: z
    .strictObject({
      width: z.number().positive().max(64),
      color: ColorSchema,
      style: z.enum(["solid", "dashed", "dotted"]).default("solid"),
      offset: z.number().min(-64).max(64).default(0),
    })
    .optional(),
});

const elementBase = {
  behavior: BehaviorSchema.optional(),
  id,
  name: z.string().min(1),
  frame: FrameSchema,
  style: BaseStyleSchema.default({}),
  /** The group this element sits in (schema v3). Its frame is then relative to the group. */
  parentId: id.optional(),
  /** Locked (schema v7): the canvas can't select or move it, nor anything inside it. */
  locked: z.literal(true).optional(),
  /** Hidden (schema v7): not drawn, nor anything inside it, and left out of exports. */
  hidden: z.literal(true).optional(),
};

export const ElementSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...elementBase, type: z.literal("text"), content: z.string() }),
  z.strictObject({ ...elementBase, type: z.literal("rect") }),
  z.strictObject({ ...elementBase, type: z.literal("ellipse") }),
  /** A group draws nothing itself: it moves, scales, rotates and fades its children together. */
  z.strictObject({ ...elementBase, type: z.literal("group") }),
  /**
   * An SVG path (schema v5): `d` in the coordinates of `viewBox` ([x, y, width, height]), drawn
   * stretched to the frame with a stroke that keeps its width. Its `draw` property reveals it.
   */
  z.strictObject({
    ...elementBase,
    type: z.literal("path"),
    d: z.string().min(1).max(200_000),
    viewBox: z.tuple([z.number(), z.number(), z.number().positive(), z.number().positive()]),
  }),
  z.strictObject({
    ...elementBase,
    type: z.literal("image"),
    src: z.string().min(1),
    alt: z.string(),
  }),
]);

export const ProjectSchema = z
  .strictObject({
    schemaVersion: z.literal(SCHEMA_VERSION),
    depth: DepthSchema.optional(),
    project: z.strictObject({
      name: z.string().min(1),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    }),
    elements: z.array(ElementSchema),
    timelines: z.array(TimelineSchema),
    /** Engine-specific extras, e.g. extensions.gsap. Adapters ignore namespaces that aren't theirs. */
    extensions: z.record(z.string(), z.unknown()).optional(),
  })
  .superRefine((doc, ctx) => {
    for (const issue of depthIssues(doc))
      ctx.addIssue({ code: "custom", path: ["depth", issue.id], message: issue.message });
    const elementIds = new Set<string>();
    doc.elements.forEach((element, index) => {
      if (elementIds.has(element.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["elements", index, "id"],
          message: `duplicate element id "${element.id}"`,
        });
      }
      elementIds.add(element.id);
    });

    // Groups: a parent must exist and be a group, and nesting can't loop.
    const byId = new Map(doc.elements.map((element) => [element.id, element]));
    doc.elements.forEach((element, index) => {
      if (element.parentId === undefined) return;
      const parent = byId.get(element.parentId);
      if (!parent || parent.type !== "group") {
        ctx.addIssue({
          code: "custom",
          path: ["elements", index, "parentId"],
          message: `parent "${element.parentId}" is not a group`,
        });
        return;
      }
      const seen = new Set([element.id]);
      let at: (typeof doc.elements)[number] | undefined = parent;
      while (at) {
        if (seen.has(at.id)) {
          ctx.addIssue({
            code: "custom",
            path: ["elements", index, "parentId"],
            message: `groups can't contain themselves ("${element.id}")`,
          });
          break;
        }
        seen.add(at.id);
        at = at.parentId ? byId.get(at.parentId) : undefined;
      }
    });

    const controls = new Set<string>();
    doc.elements.forEach((el, i) => {
      if (!el.behavior) return;
      controls.add(el.id);
      const problem = (message: string) =>
        ctx.addIssue({ code: "custom", message, path: ["elements", i, "behavior"] });
      if (!["text", "rect"].includes(el.type) || el.frame.rotation)
        problem("Choose an unrotated rectangle or text layer for a native control.");
      if (!(el.type === "text" ? el.content : el.name).trim())
        problem("Give the native button an accessible name.");
      const ancestors = new Set([el.id]);
      let parent = el.parentId;
      while (parent && !ancestors.has(parent)) {
        ancestors.add(parent);
        parent = byId.get(parent)?.parentId;
      }
      if (
        doc.timelines.some(
          ({ trigger }) =>
            (trigger.type === "hover" || trigger.type === "click") && ancestors.has(trigger.target),
        )
      )
        problem("Remove competing click or hover triggers on this control or its parent.");
    });
    // Each element property is animated by one timeline at most, so triggers can't fight.
    const clips = new Map<string, string>();
    const animatedBy = new Map<string, string>();
    /** How each split text layer is split, so every track splits it the same way. */
    const textSplitBy = new Map<string, string>();
    const timelineIds = new Set<string>();
    doc.timelines.forEach((timeline, ti) => {
      const p = timeline.playback;
      if (p) {
        const problem = (message: string) =>
          ctx.addIssue({ code: "custom", path: ["timelines", ti, "playback"], message });
        if (timeline.trigger.type !== "load") problem("Playback applies only to load timelines.");
        const d = timeline.tracks.reduce(
          (max, t) => Math.max(max, (t.keyframes.at(-1)?.t ?? 0) + lastDelay(doc as Project, t)),
          0,
        );
        try {
          sequenceDuration(d, p);
        } catch {
          problem("Repeated playback requires a nonzero pass and safe total duration.");
        }
        if (
          p.direction === "alternate" &&
          p.plays % 2 === 0 &&
          timeline.tracks.some(
            (t) =>
              ["opacity", "scale"].includes(t.property) &&
              t.keyframes[0]?.v === 0 &&
              t.keyframes.at(-1)!.v !== 0,
          )
        )
          problem(
            "This alternate entrance ends hidden. Use an odd play count or a visible initial pose.",
          );
      }

      if (
        timeline.trigger.type !== "load" &&
        timeline.trigger.type !== "pin" &&
        !elementIds.has(timeline.trigger.target)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["timelines", ti, "trigger", "target"],
          message: `trigger targets unknown element "${timeline.trigger.target}"`,
        });
      }
      if (timelineIds.has(timeline.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["timelines", ti, "id"],
          message: `duplicate timeline id "${timeline.id}"`,
        });
      }
      timelineIds.add(timeline.id);

      const markerIds = new Set<string>();
      timeline.markers.forEach((marker, mi) => {
        if (markerIds.has(marker.id)) {
          ctx.addIssue({
            code: "custom",
            path: ["timelines", ti, "markers", mi, "id"],
            message: `duplicate marker id "${marker.id}"`,
          });
        }
        markerIds.add(marker.id);
      });

      const trackIds = new Set<string>();
      timeline.tracks.forEach((track, ki) => {
        const path = ["timelines", ti, "tracks", ki];
        if (trackIds.has(track.id)) {
          ctx.addIssue({
            code: "custom",
            path: [...path, "id"],
            message: `duplicate track id "${track.id}"`,
          });
        }
        trackIds.add(track.id);

        if (!elementIds.has(track.target)) {
          ctx.addIssue({
            code: "custom",
            path: [...path, "target"],
            message: `track targets unknown element "${track.target}"`,
          });
        }

        // A staggered track animates the group's children, or the text's pieces, not the layer.
        let animated = [track.target];
        if (track.stagger) {
          const target = byId.get(track.target);
          if (target?.type === "text") {
            if (!track.stagger.by) {
              ctx.addIssue({
                code: "custom",
                path: [...path, "stagger", "by"],
                message: `stagger on text "${track.target}" splits it by "letter", "word" or "line"`,
              });
            } else if (!SPLIT_PROPERTIES.has(track.property)) {
              ctx.addIssue({
                code: "custom",
                path: [...path, "property"],
                message: `split text can't animate "${track.property}"`,
              });
            }
            const by = textSplitBy.get(track.target);
            if (by && track.stagger.by && by !== track.stagger.by) {
              ctx.addIssue({
                code: "custom",
                path: [...path, "stagger", "by"],
                message: `"${track.target}" is split by ${by} in another track; split it one way`,
              });
            }
            if (track.stagger.by) textSplitBy.set(track.target, track.stagger.by);
            animated = staggerChildren(doc as Project, track.target);
          } else {
            const children = doc.elements.filter((element) => element.parentId === track.target);
            if (target && (target.type !== "group" || children.length === 0)) {
              ctx.addIssue({
                code: "custom",
                path: [...path, "stagger"],
                message: `stagger needs a group with layers in it, or a text; "${track.target}" isn't one`,
              });
            }
            if (track.stagger.by) {
              ctx.addIssue({
                code: "custom",
                path: [...path, "stagger", "by"],
                message: `only text splits by letter or word`,
              });
            }
            animated = children.map((child) => child.id);
          }
        }
        if (track.property === "shape" && track.stagger) {
          ctx.addIssue({
            code: "custom",
            path: [...path, "stagger"],
            message: `"shape" doesn't stagger`,
          });
        }
        if (
          (track.property === "draw" || track.property === "shape") &&
          animated.some((elementId) => byId.get(elementId)?.type !== "path")
        ) {
          ctx.addIssue({
            code: "custom",
            path: [...path, "property"],
            message: `"${track.property}" animates paths only`,
          });
        }
        // Following a path (schema v6): a sibling path layer, no stagger; it plays as X and Y,
        // and Rotate when the layer turns with the path, so those count as animated.
        const played: string[] =
          track.property === "along"
            ? ["x", "y", ...(track.path?.orient ? ["rotate"] : [])]
            : [track.property];
        if (track.property === "along") {
          const mover = byId.get(track.target);
          const followed = track.path ? byId.get(track.path.target) : undefined;
          if (!track.path) {
            ctx.addIssue({
              code: "custom",
              path: [...path, "path"],
              message: `"along" names the path layer to follow`,
            });
          } else if (followed?.type !== "path" || followed.id === track.target) {
            ctx.addIssue({
              code: "custom",
              path: [...path, "path", "target"],
              message: `"${track.path.target}" isn't a path layer this one can follow`,
            });
          } else if (mover && followed.parentId !== mover.parentId) {
            ctx.addIssue({
              code: "custom",
              path: [...path, "path", "target"],
              message: `a layer follows a path beside it: "${track.path.target}" is in another group`,
            });
          }
          if (track.stagger) {
            ctx.addIssue({
              code: "custom",
              path: [...path, "stagger"],
              message: `"along" doesn't stagger`,
            });
          }
        } else if (track.path) {
          ctx.addIssue({
            code: "custom",
            path: [...path, "path"],
            message: `only an "along" track follows a path`,
          });
        }
        for (const elementId of animated)
          for (const property of played) {
            const pair = `${elementId}:${property}`;
            const owner = animatedBy.get(pair);
            if (owner !== undefined) {
              ctx.addIssue({
                code: "custom",
                path: [...path, "property"],
                message:
                  owner === timeline.id
                    ? `"${property}" on "${elementId}" already has a track in this timeline`
                    : `"${property}" on "${elementId}" is already animated by timeline "${owner}"`,
              });
            }
            animatedBy.set(pair, timeline.id);
          }

        if (
          animated.some((id) => controls.has(id)) &&
          (track.property !== "opacity" || track.stagger)
        )
          ctx.addIssue({
            code: "custom",
            message:
              "A native behavior owns the visual layer. Only independent opacity can share its target.",
            path: [...path, "property"],
          });
        if (isEffect(track.property)) {
          const target = byId.get(track.target);
          const key = track.property,
            owner = clipOwner(key);
          const issue = (message: string) =>
            ctx.addIssue({ code: "custom", path: [...path, "property"], message });
          if (track.stagger) issue("Effect tracks require a direct layer target");
          if (target && !supportsEffect(target.type, key, target.style.effects)) {
            const layers: Partial<Record<string, string>> = {
              shadowMix: "rect, image or ellipse",
              gradientMix: "rect, text or ellipse",
              borderRadius: "rect, image or text",
              strokeWidth: "path",
            };
            issue(
              `Incompatible layer or missing style.effects endpoints for ${key}: "${target.id}" is a ${target.type}` +
                (layers[key] ? `, and ${key} needs a ${layers[key]} layer with endpoints` : "") +
                (target.type === "group"
                  ? ". A group cannot carry it; choose one of its child layers."
                  : "."),
            );
          }
          if (owner) {
            const prior = clips.get(track.target);
            if (prior && prior !== owner) issue("Choose only one clip shape per layer");
            clips.set(track.target, owner);
          }
        }
        const spec = PROPERTIES[track.property];
        track.keyframes.forEach((keyframe, fi) => {
          const kfPath = [...path, "keyframes", fi];
          const previous = track.keyframes[fi - 1];
          if (previous && keyframe.t <= previous.t) {
            ctx.addIssue({
              code: "custom",
              path: [...kfPath, "t"],
              message: "keyframe times must strictly increase",
            });
          }
          if (spec.kind === "path") {
            const first = track.keyframes[0]!.v;
            if (
              typeof keyframe.v !== "string" ||
              typeof first !== "string" ||
              pathTemplate(keyframe.v).template !== pathTemplate(first).template ||
              pathTemplate(keyframe.v).numbers.length !== pathTemplate(first).numbers.length
            ) {
              ctx.addIssue({
                code: "custom",
                path: [...kfPath, "v"],
                message: `"shape" keys need the same path commands and point count`,
              });
            }
          }
          if (
            spec.kind === "color" &&
            (typeof keyframe.v !== "string" || !ColorSchema.safeParse(keyframe.v).success)
          ) {
            ctx.addIssue({
              code: "custom",
              path: [...kfPath, "v"],
              message: `"${track.property}" takes a hex colour`,
            });
          }
          if (spec.kind === "number") {
            if (typeof keyframe.v !== "number") {
              ctx.addIssue({
                code: "custom",
                path: [...kfPath, "v"],
                message: `"${track.property}" takes a number`,
              });
            } else if (
              ("min" in spec && keyframe.v < spec.min) ||
              ("max" in spec && keyframe.v > spec.max)
            ) {
              ctx.addIssue({
                code: "custom",
                path: [...kfPath, "v"],
                message: `"${track.property}" value is out of range`,
              });
            }
          }
        });
      });
    });

    // One pin per project, and no scroll or in-view timelines alongside it.
    const pins = doc.timelines.filter((timeline) => timeline.trigger.type === "pin");
    if (pins.length > 1) {
      ctx.addIssue({ code: "custom", path: ["timelines"], message: "a project can pin once" });
    }
    if (
      pins.length > 0 &&
      doc.timelines.some((t) => t.trigger.type === "scroll" || t.trigger.type === "view")
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["timelines"],
        message: "a pinned project can't also have scroll or in-view timelines",
      });
    }
  });

export type Ease = z.infer<typeof EaseSchema>;
export type SpringEase = z.infer<typeof SpringSchema>;
export type Stagger = z.infer<typeof StaggerSchema>;
export type Trigger = z.infer<typeof TriggerSchema>;
export type Keyframe = z.infer<typeof KeyframeSchema>;
export type Track = z.infer<typeof TrackSchema>;
export type Timeline = z.infer<typeof TimelineSchema>;
export type Marker = z.infer<typeof MarkerSchema>;
export type MotionElement = z.infer<typeof ElementSchema>;
export type Project = z.infer<typeof ProjectSchema>;
/** Input shape before defaults are applied (e.g. element style may be omitted). */
export type ProjectInput = z.input<typeof ProjectSchema>;
