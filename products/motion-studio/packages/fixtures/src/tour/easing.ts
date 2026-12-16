import type { ProjectInput } from "@motion-studio/core";
import {
  CANVAS,
  header,
  headerTracks,
  label,
  TOUR,
  type ElementInput,
  type TrackInput,
} from "./shared";

/**
 * Tour: the same move with every kind of easing, side by side: the four presets, a custom
 * cubic-bezier curve and two springs. Markers name the moments they all start and land.
 */
type Ease = NonNullable<TrackInput["keyframes"][number]["ease"]>;

const ROWS: { id: string; name: string; setting: string; ease: Ease }[] = [
  { id: "linear", name: "Linear", setting: 'ease: "linear"', ease: "linear" },
  { id: "ease-in", name: "Ease in", setting: 'ease: "easeIn"', ease: "easeIn" },
  { id: "ease-out", name: "Ease out", setting: 'ease: "easeOut"', ease: "easeOut" },
  { id: "ease-in-out", name: "Ease in-out", setting: 'ease: "easeInOut"', ease: "easeInOut" },
  {
    id: "custom",
    name: "Custom curve",
    setting: "ease: [0.34, 1.56, 0.64, 1]",
    ease: [0.34, 1.56, 0.64, 1],
  },
  {
    id: "bouncy",
    name: "Bouncy spring",
    setting: "spring: stiffness 170, damping 10",
    ease: { type: "spring", stiffness: 170, damping: 10, mass: 1 },
  },
  {
    id: "smooth",
    name: "Smooth spring",
    setting: "spring: stiffness 120, damping 24",
    ease: { type: "spring", stiffness: 120, damping: 24, mass: 1 },
  },
];

const COLOURS = [
  TOUR.soft,
  TOUR.accent,
  TOUR.accent,
  TOUR.accent,
  TOUR.pink,
  TOUR.warm,
  TOUR.green,
];
const START = 300;
const END = 1900;
const LANE_X = 480;
const DISTANCE = 820;

const elements: ElementInput[] = [
  ...header(
    "Tour: Easing",
    "The same move, 0 → 820 px in 1.6 s, with each easing. A key's easing shapes the segment that starts at it.",
  ),
  ...ROWS.flatMap((row, i): ElementInput[] => {
    const y = 190 + i * 96;
    return [
      ...label(row.id, 96, y, row.name, row.setting, 360),
      {
        id: `${row.id}-lane`,
        name: `${row.name} lane`,
        type: "rect",
        frame: { x: LANE_X, y: y + 24, width: DISTANCE + 40, height: 4 },
        style: { backgroundColor: "#ffffff1a", borderRadius: 2 },
      },
      {
        id: `${row.id}-dot`,
        name: `${row.name} dot`,
        type: "ellipse",
        frame: { x: LANE_X, y: y + 6, width: 40, height: 40 },
        style: { backgroundColor: COLOURS[i] },
      },
    ];
  }),
];

const tracks: TrackInput[] = ROWS.map((row) => ({
  id: `${row.id}-x`,
  target: `${row.id}-dot`,
  property: "x",
  keyframes: [
    { t: START, v: 0, ease: row.ease },
    { t: END, v: DISTANCE },
  ],
}));

export const tourEasing = {
  schemaVersion: 11,
  project: { name: "Tour: Easing", ...CANVAS },
  elements,
  timelines: [
    {
      id: "load",
      name: "On load",
      trigger: { type: "load" },
      markers: [
        { id: "start", t: START, label: "All start" },
        { id: "land", t: END, label: "All land" },
      ],
      tracks: [...headerTracks, ...tracks],
    },
  ],
} satisfies ProjectInput;
