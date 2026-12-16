import {
  EFFECT_LABELS,
  EFFECT_PROPERTIES,
  isEffect,
  isSpring,
  pathTemplate,
  type Ease,
  type MotionElement,
  type Project,
  type SpringEase,
  type Timeline,
  type Track,
} from "@motion-studio/core";
import { PARALLAX_ID } from "../state/parallax";

/** A new spring ease: a quick, gently damped settle with a little bounce. */
export const DEFAULT_SPRING: SpringEase = { type: "spring", stiffness: 170, damping: 26, mass: 1 };

export function allTracks(project: Project): Track[] {
  return project.timelines.flatMap((timeline) => timeline.tracks);
}

export function lastKeyMs(project: Project): number {
  return allTracks(project).reduce(
    (max, track) => Math.max(max, track.keyframes.at(-1)?.t ?? 0),
    0,
  );
}

export function tracksFor(project: Project, elementId: string): Track[] {
  return allTracks(project).filter((track) => track.target === elementId);
}

export function elementById(project: Project, id: string): MotionElement | undefined {
  return project.elements.find((element) => element.id === id);
}

export function easeLabel(ease: Ease | undefined): string {
  if (!ease) return "linear";
  if (typeof ease === "string") return ease;
  if (isSpring(ease)) return `spring ${ease.stiffness}/${ease.damping}/${ease.mass}`;
  return `cubic(${ease.join(", ")})`;
}

/**
 * The timeline being edited: the one chosen in the session if it still exists, else the first
 * load timeline, else the first of any kind.
 */
export function activeTimeline(project: Project, id: string | null): Timeline | undefined {
  return (
    project.timelines.find((timeline) => timeline.id === id) ??
    project.timelines.find((timeline) => timeline.trigger.type === "load") ??
    project.timelines[0]
  );
}

/** An element's tracks in one timeline. */
export const tracksIn = (timeline: Timeline | undefined, elementId: string): Track[] =>
  timeline?.tracks.filter((track) => track.target === elementId) ?? [];

/**
 * The properties already animated on an element anywhere in the project, including by a
 * staggered track on its group. A property can only be animated once (schema v4).
 */
export function animatedProperties(project: Project, elementId: string): Set<Track["property"]> {
  const parentId = project.elements.find((element) => element.id === elementId)?.parentId;
  const childIds = new Set(
    project.elements.filter((element) => element.parentId === elementId).map((e) => e.id),
  );
  return new Set(
    allTracks(project)
      .filter(
        (track) =>
          track.target === elementId ||
          (track.stagger !== undefined && track.target === parentId) ||
          // A staggered track would animate this group's children, so a child's own track blocks it.
          childIds.has(track.target),
      )
      // Following a path plays as X and Y, and Rotate when the layer turns with it (schema v6).
      .flatMap((track): Track["property"][] =>
        track.property === "along"
          ? ["along", "x", "y", ...(track.path?.orient ? (["rotate"] as const) : [])]
          : [track.property],
      ),
  );
}

const TRIGGER_NAMES = {
  load: "On load",
  hover: "Hover",
  click: "Click",
  scroll: "Scroll",
  view: "In view",
  pin: "Pinned scroll",
} as const;

/** "On load", "Hover · Plan card", "Click · Choose plan": how a timeline's tab reads. */
export function timelineLabel(project: Project, timeline: Timeline): string {
  if (timeline.trigger.type === "load")
    return timeline.name === "Main" ? "On load" : `On load · ${timeline.name}`;
  if (timeline.trigger.type === "pin") return `Pinned scroll · ${timeline.trigger.length}×`;
  if (timeline.id === PARALLAX_ID) return "Parallax";
  const target = elementById(project, timeline.trigger.target)?.name ?? timeline.trigger.target;
  return `${TRIGGER_NAMES[timeline.trigger.type]} · ${target}`;
}

const PROPERTY_LABELS: Record<Track["property"], string> = {
  ...EFFECT_LABELS,
  opacity: "Opacity",
  x: "X",
  y: "Y",
  scale: "Scale",
  rotate: "Rotate",
  backgroundColor: "Fill",
  draw: "Draw",
  shape: "Shape",
  blur: "Blur",
  brightness: "Brightness",
  saturate: "Saturation",
  grayscale: "Grayscale",
  along: "Along path",
};

export const propertyLabel = (property: Track["property"]) => PROPERTY_LABELS[property];

export function formatValue(property: Track["property"], value: number | string): string {
  if (property === "shape" && typeof value === "string") {
    return `${Math.floor(pathTemplate(value).numbers.length / 2)} pts`;
  }
  if (typeof value === "string") return value.toUpperCase();
  if (isEffect(property)) {
    const unit = EFFECT_PROPERTIES[property].unit;
    return String(value) + (unit === "none" ? "" : unit);
  }
  switch (property) {
    case "x":
    case "y":
      return `${value} px`;
    case "rotate":
      return `${value}°`;
    case "blur":
      return `${value} px`;
    case "opacity":
    case "draw":
    case "along":
    case "brightness":
    case "saturate":
    case "grayscale":
      return `${Math.round(value * 100)}%`;
    default:
      return String(value);
  }
}

export const ELEMENT_KIND: Record<MotionElement["type"], string> = {
  text: "Text",
  rect: "Rectangle",
  ellipse: "Ellipse",
  image: "Image",
  group: "Group",
  path: "Path",
};
