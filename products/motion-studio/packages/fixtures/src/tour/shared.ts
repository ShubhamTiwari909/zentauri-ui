import type { ProjectInput } from "@motion-studio/core";

/**
 * Shared pieces of the feature tour: short samples that each show one part of Motion Studio,
 * with every layer labelled by the setting it demonstrates, so a new user can open one, select
 * a layer and see how its keys and settings make the animation.
 */

export type ElementInput = ProjectInput["elements"][number];
export type TimelineInput = ProjectInput["timelines"][number];
export type TrackInput = TimelineInput["tracks"][number];

export const TOUR = {
  backdrop: "#12151c",
  card: "#1b2030",
  ink: "#eef0f5",
  soft: "#9aa3b5",
  accent: "#7c8cff",
  warm: "#ff8a5c",
  green: "#3ecf8e",
  pink: "#ff6fae",
} as const;

/** Every tour sample's canvas. */
export const CANVAS = { width: 1440, height: 900 } as const;

/**
 * The backdrop, title and hint every tour sample starts with. The backdrop is locked, so a
 * click on empty canvas never selects it.
 */
export function header(title: string, hint: string): ElementInput[] {
  return [
    {
      id: "backdrop",
      name: "Backdrop",
      type: "rect",
      locked: true,
      frame: { x: 0, y: 0, ...CANVAS },
      style: { backgroundColor: TOUR.backdrop },
    },
    {
      id: "title",
      name: "Title",
      type: "text",
      content: title,
      frame: { x: 96, y: 52, width: 1248, height: 56 },
      style: { fontSize: 40, fontWeight: 700, color: TOUR.ink },
    },
    {
      id: "hint",
      name: "Hint",
      type: "text",
      content: hint,
      frame: { x: 96, y: 112, width: 1248, height: 28 },
      style: { fontSize: 18, color: TOUR.soft },
    },
  ];
}

/**
 * A label: the feature's name, and below it in monospace the setting that makes it, as it
 * reads in the project file.
 */
export function label(
  id: string,
  x: number,
  y: number,
  name: string,
  setting: string,
  width = 320,
  parentId?: string,
): ElementInput[] {
  return [
    {
      id: `${id}-label`,
      name: `${name} label`,
      type: "text",
      content: name,
      frame: { x, y, width, height: 28 },
      style: { fontSize: 20, fontWeight: 600, color: TOUR.ink },
      ...(parentId && { parentId }),
    },
    {
      id: `${id}-setting`,
      name: `${name} setting`,
      type: "text",
      content: setting,
      frame: { x, y: y + 30, width, height: 22 },
      style: { fontFamily: "mono", fontSize: 14, color: TOUR.soft },
      ...(parentId && { parentId }),
    },
  ];
}

/** The title and hint fade in on load: every tour sample has a load timeline. */
export const headerTracks: TrackInput[] = [
  {
    id: "title-opacity",
    target: "title",
    property: "opacity",
    keyframes: [
      { t: 0, v: 0, ease: "easeOut" },
      { t: 400, v: 1 },
    ],
  },
  {
    id: "hint-opacity",
    target: "hint",
    property: "opacity",
    keyframes: [
      { t: 100, v: 0, ease: "easeOut" },
      { t: 500, v: 1 },
    ],
  },
];
