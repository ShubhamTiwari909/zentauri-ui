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
 * Tour: stagger. On the left, one track on a group of bars plays on each bar in turn, from the
 * first, the last or the centre. On the right, a track on a text layer splits it into letters,
 * words or lines.
 */
const GROUPS = [
  { from: "first", name: "From the first", colour: TOUR.accent },
  { from: "last", name: "From the last", colour: TOUR.warm },
  { from: "center", name: "From the centre", colour: TOUR.green },
] as const;

const TEXTS = [
  {
    id: "letters",
    name: "By letter",
    setting: 'stagger: { each: 35, by: "letter" }',
    content: "Letter by letter",
    by: "letter",
    from: "first",
    each: 35,
    size: 44,
    height: 56,
  },
  {
    id: "words",
    name: "By word, from the centre",
    setting: 'stagger: { each: 90, from: "center", by: "word" }',
    content: "Words spread out from the middle",
    by: "word",
    from: "center",
    each: 90,
    size: 32,
    height: 44,
  },
  {
    id: "lines",
    name: "By line",
    setting: 'stagger: { each: 160, by: "line" }',
    content: "Line by line,\neach one slides\nin from the left",
    by: "line",
    from: "first",
    each: 160,
    size: 30,
    height: 130,
  },
] as const;

const BAR = { width: 32, height: 88, gap: 24 };

const elements: ElementInput[] = [
  ...header(
    "Tour: Stagger",
    "A track on a group plays on each layer in it, one after another. On a text, it plays on its letters, words or lines.",
  ),
  ...GROUPS.flatMap(({ from, name, colour }, row): ElementInput[] => {
    const y = 196 + row * 160;
    const id = `bars-${from}`;
    return [
      ...label(id, 96, y, name, `stagger: { each: 90, from: "${from}" }`, 320),
      {
        id,
        name: `Bars, ${name.toLowerCase()}`,
        type: "group",
        frame: { x: 440, y: y - 8, width: 5 * BAR.width + 4 * BAR.gap, height: BAR.height },
      },
      ...Array.from({ length: 5 }, (_, i): ElementInput => ({
        id: `${id}-${i + 1}`,
        name: `Bar ${i + 1}`,
        type: "rect",
        parentId: id,
        frame: { x: i * (BAR.width + BAR.gap), y: 0, width: BAR.width, height: BAR.height },
        style: { backgroundColor: colour, borderRadius: 8 },
      })),
    ];
  }),
  ...TEXTS.flatMap((text, row): ElementInput[] => {
    const y = 188 + row * 168;
    return [
      ...label(text.id, 800, y, text.name, text.setting, 544),
      {
        id: text.id,
        name: text.name,
        type: "text",
        content: text.content,
        frame: { x: 800, y: y + 62, width: 544, height: text.height },
        style: { fontSize: text.size, fontWeight: 700, lineHeight: 1.3, color: TOUR.ink },
      },
    ];
  }),
];

const tracks: TrackInput[] = [
  ...GROUPS.flatMap(({ from }): TrackInput[] => [
    {
      id: `bars-${from}-y`,
      target: `bars-${from}`,
      property: "y",
      stagger: { each: 90, from },
      keyframes: [
        { t: 300, v: 60, ease: "easeOut" },
        { t: 900, v: 0 },
      ],
    },
    {
      id: `bars-${from}-opacity`,
      target: `bars-${from}`,
      property: "opacity",
      stagger: { each: 90, from },
      keyframes: [
        { t: 300, v: 0, ease: "easeOut" },
        { t: 700, v: 1 },
      ],
    },
  ]),
  ...TEXTS.flatMap((text): TrackInput[] => {
    const stagger = { each: text.each, from: text.from, by: text.by };
    const moves =
      text.by === "line"
        ? { property: "x" as const, from: -60 }
        : { property: "y" as const, from: 24 };
    return [
      {
        id: `${text.id}-opacity`,
        target: text.id,
        property: "opacity",
        stagger,
        keyframes: [
          { t: 400, v: 0, ease: "easeOut" },
          { t: 800, v: 1 },
        ],
      },
      {
        id: `${text.id}-${moves.property}`,
        target: text.id,
        property: moves.property,
        stagger,
        keyframes: [
          { t: 400, v: moves.from, ease: "easeOut" },
          { t: 900, v: 0 },
        ],
      },
    ];
  }),
];

export const tourStagger = {
  schemaVersion: 10,
  project: { name: "Tour: Stagger", ...CANVAS },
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
