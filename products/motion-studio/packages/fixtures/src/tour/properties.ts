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
 * Tour: every animatable property except the path ones (see Tour: Paths and shapes), one tile
 * each, cascading in on load. Each row's label shows the track's property and its two keys.
 */
const ROWS = [
  { property: "opacity", name: "Opacity", setting: "opacity: 0 → 1", from: 0, to: 1 },
  { property: "x", name: "X", setting: "x: 0 → 200 px", from: 0, to: 200 },
  { property: "y", name: "Y", setting: "y: 40 → 0 px", from: 40, to: 0 },
  { property: "scale", name: "Scale", setting: "scale: 0.3 → 1", from: 0.3, to: 1 },
  { property: "rotate", name: "Rotate", setting: "rotate: 0 → 180°", from: 0, to: 180 },
  {
    property: "backgroundColor",
    name: "Fill colour",
    setting: "backgroundColor: #ff8a5c → #7c8cff",
    from: TOUR.warm,
    to: TOUR.accent,
  },
  { property: "blur", name: "Blur", setting: "blur: 16 → 0 px", from: 16, to: 0 },
  { property: "brightness", name: "Brightness", setting: "brightness: 0.2 → 1", from: 0.2, to: 1 },
  { property: "saturate", name: "Saturate", setting: "saturate: 0 → 1", from: 0, to: 1 },
  { property: "grayscale", name: "Grayscale", setting: "grayscale: 1 → 0", from: 1, to: 0 },
] as const;

/** Ids are kebab-case: "background-color-tile". */
const slug = (property: string) => property.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Two columns of five rows. */
const place = (i: number) => ({ x: i < 5 ? 96 : 776, y: 196 + (i % 5) * 136 });

/** The colour filters show best on a colourful tile. */
const colourful = (property: string) => ["saturate", "grayscale"].includes(property);

const elements: ElementInput[] = [
  ...header(
    "Tour: Properties",
    "Each tile animates one property on a load timeline. Select a tile to see its track and keys in the timeline.",
  ),
  ...ROWS.flatMap((row, i): ElementInput[] => {
    const { x, y } = place(i);
    return [
      ...label(slug(row.property), x, y, row.name, row.setting, 310),
      {
        id: `${slug(row.property)}-tile`,
        name: `${row.name} tile`,
        type: "rect",
        frame: { x: x + 330, y: y - 8, width: 72, height: 72 },
        style: {
          backgroundColor: row.property === "backgroundColor" ? TOUR.warm : TOUR.accent,
          borderRadius: 16,
          ...(colourful(row.property) && {
            gradient: {
              type: "linear",
              angle: 135,
              stops: [
                { color: TOUR.warm, at: 0 },
                { color: TOUR.pink, at: 0.5 },
                { color: TOUR.accent, at: 1 },
              ],
            },
          }),
        },
      },
    ];
  }),
];

const tracks: TrackInput[] = ROWS.map((row, i) => {
  const start = 300 + i * 120;
  return {
    id: `${slug(row.property)}-track`,
    target: `${slug(row.property)}-tile`,
    property: row.property,
    keyframes: [
      { t: start, v: row.from, ease: "easeInOut" },
      { t: start + 900, v: row.to },
    ],
  };
});

export const tourProperties = {
  schemaVersion: 10,
  project: { name: "Tour: Properties", ...CANVAS },
  elements,
  timelines: [
    {
      id: "load",
      name: "On load",
      trigger: { type: "load" },
      markers: [],
      tracks: [...headerTracks, ...tracks],
    },
  ],
} satisfies ProjectInput;
