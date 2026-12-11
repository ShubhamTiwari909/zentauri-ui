import {
  ProjectSchema,
  type AnimatableProperty,
  type Ease,
  type MotionElement,
  type Project,
  type PropertyValue,
  type Stagger,
  type Track,
} from "@motion-studio/core";
import { produce } from "immer";
import { addInteraction, timelineIn } from "../state/edits";

/**
 * The preset library (Phase 7): ready-made animations applied to the selected layer at the
 * playhead. Values are relative to the layer: an entrance ends where the layer already sits, at
 * its own opacity. Interaction presets make their own hover, click or in-view timeline.
 */

type PresetKey = { dt: number; v: PropertyValue; ease?: Ease };
type PresetTrack = { property: AnimatableProperty; keys: PresetKey[]; stagger?: Stagger };

export type PresetGroup = "Enter" | "Springs" | "Emphasis" | "Exit" | "Interactions";

export type Preset = {
  id: string;
  label: string;
  group: PresetGroup;
  hint: string;
  /** Which layers it suits. */
  fits: (element: MotionElement, project: Project) => boolean;
  tracks: (element: MotionElement) => PresetTrack[];
  /** Interaction presets make a timeline with this trigger on the layer. */
  trigger?: "hover" | "click" | "view";
};

const spring = (stiffness: number, damping: number, mass = 1): Ease => ({
  type: "spring",
  stiffness,
  damping,
  mass,
});

const opacityOf = (element: MotionElement) => element.style.opacity ?? 1;
const any = () => true;
const notGroup = (element: MotionElement) => element.type !== "group";
const hasChildren = (element: MotionElement, project: Project) =>
  element.type === "group" && project.elements.some((child) => child.parentId === element.id);

const fadeIn = (element: MotionElement, at = 0, length = 400): PresetTrack => ({
  property: "opacity",
  keys: [
    { dt: at, v: 0, ease: "easeOut" },
    { dt: at + length, v: opacityOf(element) },
  ],
});

export const PRESETS: Preset[] = [
  {
    id: "fade-in",
    label: "Fade in",
    group: "Enter",
    hint: "From transparent to its own opacity.",
    fits: any,
    tracks: (element) => [fadeIn(element)],
  },
  {
    id: "slide-up",
    label: "Slide up",
    group: "Enter",
    hint: "Rises 40 px into place on a spring as it fades in.",
    fits: any,
    tracks: (element) => [
      fadeIn(element, 0, 300),
      {
        property: "y",
        keys: [
          { dt: 0, v: 40, ease: spring(220, 24) },
          { dt: 700, v: 0 },
        ],
      },
    ],
  },
  {
    id: "slide-in-left",
    label: "Slide in",
    group: "Enter",
    hint: "Slides 60 px in from the left on a spring as it fades in.",
    fits: any,
    tracks: (element) => [
      fadeIn(element, 0, 300),
      {
        property: "x",
        keys: [
          { dt: 0, v: -60, ease: spring(220, 24) },
          { dt: 700, v: 0 },
        ],
      },
    ],
  },
  {
    id: "pop-in",
    label: "Pop in",
    group: "Enter",
    hint: "Grows from 60% with a little bounce.",
    fits: any,
    tracks: (element) => [
      fadeIn(element, 0, 200),
      {
        property: "scale",
        keys: [
          { dt: 0, v: 0.6, ease: spring(400, 18) },
          { dt: 600, v: 1 },
        ],
      },
    ],
  },
  {
    id: "drop-in",
    label: "Drop in",
    group: "Enter",
    hint: "Falls 80 px into place and bounces.",
    fits: any,
    tracks: (element) => [
      fadeIn(element, 0, 200),
      {
        property: "y",
        keys: [
          { dt: 0, v: -80, ease: spring(300, 10) },
          { dt: 900, v: 0 },
        ],
      },
    ],
  },
  {
    id: "spin-in",
    label: "Spin in",
    group: "Enter",
    hint: "Turns a quarter turn into place as it grows.",
    fits: any,
    tracks: (element) => [
      fadeIn(element, 0, 300),
      {
        property: "rotate",
        keys: [
          { dt: 0, v: -90, ease: "easeOut" },
          { dt: 600, v: 0 },
        ],
      },
      {
        property: "scale",
        keys: [
          { dt: 0, v: 0.8, ease: "easeOut" },
          { dt: 600, v: 1 },
        ],
      },
    ],
  },
  {
    id: "blur-in",
    label: "Blur in",
    group: "Enter",
    hint: "Comes into focus from a 16 px blur as it fades in.",
    fits: any,
    tracks: (element) => [
      fadeIn(element, 0, 300),
      {
        property: "blur",
        keys: [
          { dt: 0, v: 16, ease: "easeOut" },
          { dt: 600, v: element.style.filter?.blur ?? 0 },
        ],
      },
    ],
  },
  // Split text: the text's letters or words (schema v6), or lines (schema v7), play in turn.
  {
    id: "type-in",
    label: "Type in",
    group: "Enter",
    hint: "Letters fade in and rise 12 px, one after another.",
    fits: (element) => element.type === "text",
    tracks: () => [
      {
        property: "opacity",
        stagger: { each: 35, from: "first", by: "letter" },
        keys: [
          { dt: 0, v: 0, ease: "easeOut" },
          { dt: 300, v: 1 },
        ],
      },
      {
        property: "y",
        stagger: { each: 35, from: "first", by: "letter" },
        keys: [
          { dt: 0, v: 12, ease: spring(300, 20) },
          { dt: 500, v: 0 },
        ],
      },
    ],
  },
  {
    id: "word-cascade",
    label: "Word cascade",
    group: "Enter",
    hint: "Words rise 24 px into place in turn, on a spring.",
    fits: (element) => element.type === "text",
    tracks: () => [
      {
        property: "opacity",
        stagger: { each: 90, from: "first", by: "word" },
        keys: [
          { dt: 0, v: 0, ease: "easeOut" },
          { dt: 250, v: 1 },
        ],
      },
      {
        property: "y",
        stagger: { each: 90, from: "first", by: "word" },
        keys: [
          { dt: 0, v: 24, ease: spring(260, 18) },
          { dt: 700, v: 0 },
        ],
      },
    ],
  },
  {
    id: "line-by-line",
    label: "Line by line",
    group: "Enter",
    hint: "Each line slides in 32 px from the left in turn. Lines are where the text breaks.",
    fits: (element) => element.type === "text" && /\n/.test(element.content),
    tracks: () => [
      {
        property: "opacity",
        stagger: { each: 160, from: "first", by: "line" },
        keys: [
          { dt: 0, v: 0, ease: "easeOut" },
          { dt: 350, v: 1 },
        ],
      },
      {
        property: "x",
        stagger: { each: 160, from: "first", by: "line" },
        keys: [
          { dt: 0, v: -32, ease: "easeOut" },
          { dt: 500, v: 0 },
        ],
      },
    ],
  },
  {
    id: "draw-on",
    label: "Draw on",
    group: "Enter",
    hint: "Draws the path's stroke from end to end.",
    fits: (element) => element.type === "path",
    tracks: () => [
      {
        property: "draw",
        keys: [
          { dt: 0, v: 0, ease: "easeInOut" },
          { dt: 1000, v: 1 },
        ],
      },
    ],
  },
  {
    id: "stagger-in",
    label: "Stagger in",
    group: "Enter",
    hint: "The group's layers rise and fade in one after another, 80 ms apart.",
    fits: hasChildren,
    tracks: () => [
      {
        property: "opacity",
        stagger: { each: 80, from: "first" },
        keys: [
          { dt: 0, v: 0, ease: "easeOut" },
          { dt: 300, v: 1 },
        ],
      },
      {
        property: "y",
        stagger: { each: 80, from: "first" },
        keys: [
          { dt: 0, v: 24, ease: spring(260, 24) },
          { dt: 600, v: 0 },
        ],
      },
    ],
  },
  // Springs: motion that overshoots and settles. Each segment lasts as long as its spring takes
  // to settle (core's springSettleTime), so no bounce is cut short.
  {
    id: "bounce-in",
    label: "Bounce in",
    group: "Springs",
    hint: "Grows from 30% and bounces past its size before settling.",
    fits: any,
    tracks: (element) => [
      fadeIn(element, 0, 150),
      {
        property: "scale",
        keys: [
          { dt: 0, v: 0.3, ease: spring(300, 12) },
          { dt: 1100, v: 1 },
        ],
      },
    ],
  },
  {
    id: "elastic-slide",
    label: "Elastic slide",
    group: "Springs",
    hint: "Shoots in 160 px from the left, overshoots and springs back.",
    fits: any,
    tracks: (element) => [
      fadeIn(element, 0, 200),
      {
        property: "x",
        keys: [
          { dt: 0, v: -160, ease: spring(250, 12) },
          { dt: 1150, v: 0 },
        ],
      },
    ],
  },
  {
    id: "jelly",
    label: "Jelly",
    group: "Springs",
    hint: "Swells 12%, then wobbles back to its size.",
    fits: notGroup,
    tracks: () => [
      {
        property: "scale",
        keys: [
          { dt: 0, v: 1, ease: "easeOut" },
          { dt: 120, v: 1.12, ease: spring(450, 11) },
          { dt: 1420, v: 1 },
        ],
      },
    ],
  },
  {
    id: "swing",
    label: "Swing",
    group: "Springs",
    hint: "Tips 14° and swings back and forth to rest, like a hanging sign.",
    fits: any,
    tracks: () => [
      {
        property: "rotate",
        keys: [
          { dt: 0, v: 0, ease: "easeOut" },
          { dt: 100, v: -14, ease: spring(260, 9) },
          { dt: 1600, v: 0 },
        ],
      },
    ],
  },
  {
    id: "pulse",
    label: "Pulse",
    group: "Emphasis",
    hint: "Swells 6% and settles back.",
    fits: notGroup,
    tracks: () => [
      {
        property: "scale",
        keys: [
          { dt: 0, v: 1, ease: "easeInOut" },
          { dt: 300, v: 1.06, ease: "easeInOut" },
          { dt: 600, v: 1 },
        ],
      },
    ],
  },
  {
    id: "flash",
    label: "Flash",
    group: "Emphasis",
    hint: "Brightens to 160% and fades back, like a camera flash.",
    fits: any,
    tracks: (element) => {
      const rest = element.style.filter?.brightness ?? 1;
      return [
        {
          property: "brightness",
          keys: [
            { dt: 0, v: rest, ease: "easeOut" },
            { dt: 120, v: 1.6, ease: "easeIn" },
            { dt: 520, v: rest },
          ],
        },
      ];
    },
  },
  {
    id: "shake",
    label: "Shake",
    group: "Emphasis",
    hint: "A quick side-to-side shake, like a wrong answer.",
    fits: any,
    tracks: () => [
      {
        property: "x",
        keys: [
          { dt: 0, v: 0 },
          { dt: 80, v: -10 },
          { dt: 180, v: 10 },
          { dt: 280, v: -6 },
          { dt: 380, v: 6 },
          { dt: 480, v: 0 },
        ],
      },
    ],
  },
  {
    id: "wiggle",
    label: "Wiggle",
    group: "Emphasis",
    hint: "Tilts back and forth and comes to rest.",
    fits: any,
    tracks: () => [
      {
        property: "rotate",
        keys: [
          { dt: 0, v: 0, ease: "easeInOut" },
          { dt: 120, v: -6, ease: "easeInOut" },
          { dt: 260, v: 6, ease: "easeInOut" },
          { dt: 400, v: -3, ease: "easeInOut" },
          { dt: 520, v: 0 },
        ],
      },
    ],
  },
  {
    id: "fade-out",
    label: "Fade out",
    group: "Exit",
    hint: "From its own opacity to transparent.",
    fits: any,
    tracks: (element) => [
      {
        property: "opacity",
        keys: [
          { dt: 0, v: opacityOf(element), ease: "easeIn" },
          { dt: 400, v: 0 },
        ],
      },
    ],
  },
  {
    id: "shrink-out",
    label: "Shrink out",
    group: "Exit",
    hint: "Shrinks to 60% as it fades away.",
    fits: any,
    tracks: (element) => [
      {
        property: "opacity",
        keys: [
          { dt: 0, v: opacityOf(element), ease: "easeIn" },
          { dt: 350, v: 0 },
        ],
      },
      {
        property: "scale",
        keys: [
          { dt: 0, v: 1, ease: "easeIn" },
          { dt: 400, v: 0.6 },
        ],
      },
    ],
  },
  {
    id: "lift-on-hover",
    label: "Lift on hover",
    group: "Interactions",
    hint: "Rises 8 px and grows 3% while the pointer is over it.",
    fits: any,
    trigger: "hover",
    tracks: () => [
      {
        property: "y",
        keys: [
          { dt: 0, v: 0, ease: spring(300, 20) },
          { dt: 500, v: -8 },
        ],
      },
      {
        property: "scale",
        keys: [
          { dt: 0, v: 1, ease: spring(300, 20) },
          { dt: 500, v: 1.03 },
        ],
      },
    ],
  },
  {
    id: "grow-on-hover",
    label: "Grow on hover",
    group: "Interactions",
    hint: "Grows 6% while the pointer is over it.",
    fits: any,
    trigger: "hover",
    tracks: () => [
      {
        property: "scale",
        keys: [
          { dt: 0, v: 1, ease: spring(260, 20) },
          { dt: 500, v: 1.06 },
        ],
      },
    ],
  },
  {
    id: "press-on-click",
    label: "Press on click",
    group: "Interactions",
    hint: "Dips to 94% and springs back on every click.",
    fits: notGroup,
    trigger: "click",
    tracks: () => [
      {
        property: "scale",
        keys: [
          { dt: 0, v: 1, ease: "easeOut" },
          { dt: 100, v: 0.94, ease: spring(400, 16) },
          { dt: 500, v: 1 },
        ],
      },
    ],
  },
  {
    id: "reveal-in-view",
    label: "Reveal in view",
    group: "Interactions",
    hint: "Rises and fades in the first time it scrolls into view.",
    fits: any,
    trigger: "view",
    tracks: (element) => [
      fadeIn(element, 0, 400),
      {
        property: "y",
        keys: [
          { dt: 0, v: 32, ease: spring(200, 22) },
          { dt: 700, v: 0 },
        ],
      },
    ],
  },
];

/**
 * Apply a preset to a layer, as one edit. A load preset goes into `timelineId` at `atMs`,
 * replacing any track it shares with that timeline; an interaction preset makes a new timeline
 * on the layer, starting at 0. Refused, with the schema's reason, when the result wouldn't be a
 * valid project: most often because another timeline already animates one of its properties.
 */
export function applyPreset(
  project: Project,
  preset: Preset,
  elementId: string,
  atMs: number,
  timelineId: string | null,
):
  | {
      recipe: (draft: Project) => void;
      timelineId: string | null;
      firstKey: { trackId: string; t: number };
    }
  | { error: string } {
  const element = project.elements.find((candidate) => candidate.id === elementId);
  if (!element) return { error: "Select a layer first." };
  if (!preset.fits(element, project)) return { error: `${preset.label} doesn't suit this layer.` };

  const interaction = preset.trigger ? addInteraction(project, preset.trigger, elementId) : null;
  const target = preset.trigger
    ? undefined
    : (project.timelines.find((timeline) => timeline.id === timelineId) ??
      project.timelines.find((timeline) => timeline.trigger.type === "load"));

  const start = preset.trigger ? 0 : Math.max(0, Math.round(atMs));
  const taken = new Set([
    ...project.elements.map((e) => e.id),
    ...project.timelines.flatMap((timeline) => timeline.tracks.map((t) => t.id)),
  ]);
  const tracks: Track[] = preset.tracks(element).map((plan) => {
    const existing = target?.tracks.find(
      (track) => track.target === elementId && track.property === plan.property,
    );
    let id = existing?.id;
    if (!id) {
      const base = `${elementId}-${plan.property.toLowerCase()}`;
      id = base;
      for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
      taken.add(id);
    }
    return {
      id,
      target: elementId,
      property: plan.property,
      keyframes: plan.keys.map((key) => ({
        t: start + key.dt,
        v: key.v,
        ...(key.ease !== undefined && key.ease !== "linear" && { ease: key.ease }),
      })),
      ...(plan.stagger && { stagger: plan.stagger }),
    };
  });

  const recipe = (draft: Project) => {
    if (interaction) interaction.recipe(draft);
    const timeline = timelineIn(draft, interaction?.id ?? target?.id);
    for (const track of tracks) {
      const index = timeline.tracks.findIndex((existing) => existing.id === track.id);
      if (index === -1) timeline.tracks.push(track);
      else timeline.tracks[index] = track;
    }
  };

  // The schema knows every rule (one timeline per property, stagger, draw on paths): ask it.
  const checked = ProjectSchema.safeParse(produce(project, recipe));
  if (!checked.success) {
    const reason = checked.error.issues[0]?.message ?? "the result isn't a valid project";
    return { error: `${preset.label} can't be applied here: ${reason}.` };
  }
  return {
    recipe,
    timelineId: interaction?.id ?? target?.id ?? null,
    firstKey: { trackId: tracks[0]!.id, t: tracks[0]!.keyframes.at(-1)!.t },
  };
}
