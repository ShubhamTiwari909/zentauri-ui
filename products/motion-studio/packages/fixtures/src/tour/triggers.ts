import type { ProjectInput } from "@motion-studio/core";
import {
  CANVAS,
  header,
  headerTracks,
  label,
  TOUR,
  type ElementInput,
  type TimelineInput,
} from "./shared";

/**
 * Tour: what starts a timeline. Each card is a group that a trigger listens to: hover, click
 * (toggle or restart), in view (every time or once) and scroll. Switch the canvas to Try to
 * hover, click and scroll it as a visitor would.
 */
const CARD = { width: 384, height: 288 };
const COLUMNS = [96, 528, 960];
const ROWS = [180, 500];

type Card = { id: string; name: string; setting: string; column: number; row: number };

/** A card: a group holding its background, label and the layer that moves. */
function card({ id, name, setting, column, row }: Card, demo: ElementInput[]): ElementInput[] {
  return [
    {
      id,
      name: `${name} card`,
      type: "group",
      frame: { x: COLUMNS[column]!, y: ROWS[row]!, ...CARD },
    },
    {
      id: `${id}-bg`,
      name: `${name} background`,
      type: "rect",
      parentId: id,
      frame: { x: 0, y: 0, ...CARD },
      style: { backgroundColor: TOUR.card, borderRadius: 20 },
    },
    ...label(id, 24, 20, name, setting, CARD.width - 48, id),
    ...demo.map((element) => ({ ...element, parentId: id })),
  ];
}

/** A tile in the middle of a card's lower part. */
const tile = (id: string, colour: string, size = 104): ElementInput => ({
  id,
  name: "Tile",
  type: "rect",
  frame: { x: (CARD.width - size) / 2, y: 104 + (152 - size) / 2, width: size, height: size },
  style: { backgroundColor: colour, borderRadius: 24 },
});

const CARDS = {
  hover: {
    id: "hover-card",
    name: "Hover",
    setting: '{ type: "hover" }',
    column: 0,
    row: 0,
  },
  toggle: {
    id: "toggle-card",
    name: "Click to toggle",
    setting: '{ type: "click", action: "toggle" }',
    column: 1,
    row: 0,
  },
  restart: {
    id: "restart-card",
    name: "Click to restart",
    setting: '{ type: "click", action: "restart" }',
    column: 2,
    row: 0,
  },
  view: {
    id: "view-card",
    name: "In view, every time",
    setting: '{ type: "view", once: false }',
    column: 0,
    row: 1,
  },
  once: {
    id: "once-card",
    name: "In view, once",
    setting: '{ type: "view", once: true }',
    column: 1,
    row: 1,
  },
  scroll: {
    id: "scroll-card",
    name: "Scroll",
    setting: '{ type: "scroll" }',
    column: 2,
    row: 1,
  },
} as const satisfies Record<string, Card>;

const elements: ElementInput[] = [
  ...header(
    "Tour: Triggers",
    "Each card plays its own timeline. Switch the canvas to Try, then hover, click and scroll.",
  ),
  ...card(CARDS.hover, [tile("hover-tile", TOUR.accent)]),
  ...card(CARDS.toggle, [
    {
      id: "switch-track",
      name: "Switch",
      type: "rect",
      frame: { x: 132, y: 152, width: 120, height: 56 },
      style: { backgroundColor: "#2a3040", borderRadius: 28 },
    },
    {
      id: "switch-knob",
      name: "Knob",
      type: "ellipse",
      frame: { x: 138, y: 158, width: 44, height: 44 },
      style: { backgroundColor: TOUR.ink },
    },
  ]),
  ...card(CARDS.restart, [tile("restart-tile", TOUR.warm, 96)]),
  ...card(CARDS.view, [tile("view-tile", TOUR.green)]),
  ...card(CARDS.once, [tile("once-tile", TOUR.pink)]),
  ...card(CARDS.scroll, [
    {
      id: "scroll-lane",
      name: "Lane",
      type: "rect",
      frame: { x: 40, y: 178, width: 304, height: 4 },
      style: { backgroundColor: "#ffffff1a", borderRadius: 2 },
    },
    {
      id: "scroll-dot",
      name: "Progress dot",
      type: "ellipse",
      frame: { x: 28, y: 168, width: 24, height: 24 },
      style: { backgroundColor: TOUR.accent },
    },
    {
      id: "scroll-gear",
      name: "Gear",
      type: "rect",
      frame: { x: 168, y: 216, width: 48, height: 48 },
      style: { backgroundColor: TOUR.soft, borderRadius: [4, 24, 4, 24] },
    },
  ]),
];

const timelines: TimelineInput[] = [
  { id: "load", name: "On load", trigger: { type: "load" }, markers: [], tracks: headerTracks },
  {
    id: "hover",
    name: "Hover",
    trigger: { type: "hover", target: CARDS.hover.id },
    markers: [],
    tracks: [
      {
        id: "hover-tile-scale",
        target: "hover-tile",
        property: "scale",
        keyframes: [
          { t: 0, v: 1, ease: { type: "spring", stiffness: 260, damping: 18, mass: 1 } },
          { t: 500, v: 1.2 },
        ],
      },
      {
        id: "hover-tile-rotate",
        target: "hover-tile",
        property: "rotate",
        keyframes: [
          { t: 0, v: 0, ease: "easeOut" },
          { t: 500, v: 12 },
        ],
      },
      {
        id: "hover-tile-fill",
        target: "hover-tile",
        property: "backgroundColor",
        keyframes: [
          { t: 0, v: TOUR.accent, ease: "easeOut" },
          { t: 500, v: TOUR.pink },
        ],
      },
    ],
  },
  {
    id: "toggle",
    name: "Toggle",
    trigger: { type: "click", target: CARDS.toggle.id, action: "toggle" },
    markers: [],
    tracks: [
      {
        id: "switch-knob-x",
        target: "switch-knob",
        property: "x",
        keyframes: [
          { t: 0, v: 0, ease: "easeInOut" },
          { t: 300, v: 64 },
        ],
      },
      {
        id: "switch-track-fill",
        target: "switch-track",
        property: "backgroundColor",
        keyframes: [
          { t: 0, v: "#2a3040", ease: "easeInOut" },
          { t: 300, v: TOUR.green },
        ],
      },
    ],
  },
  {
    id: "restart",
    name: "Restart",
    trigger: { type: "click", target: CARDS.restart.id, action: "restart" },
    markers: [],
    tracks: [
      {
        id: "restart-tile-rotate",
        target: "restart-tile",
        property: "rotate",
        keyframes: [
          { t: 0, v: 0, ease: "easeInOut" },
          { t: 700, v: 360 },
        ],
      },
      {
        id: "restart-tile-scale",
        target: "restart-tile",
        property: "scale",
        keyframes: [
          { t: 0, v: 1, ease: "easeOut" },
          { t: 350, v: 0.7, ease: "easeIn" },
          { t: 700, v: 1 },
        ],
      },
    ],
  },
  ...(["view", "once"] as const).map((kind): TimelineInput => ({
    id: kind,
    name: kind === "view" ? "In view" : "In view once",
    trigger: { type: "view", target: CARDS[kind].id, inset: 0.1, once: kind === "once" },
    markers: [],
    tracks: [
      {
        id: `${kind}-tile-scale`,
        target: `${kind}-tile`,
        property: "scale",
        keyframes: [
          { t: 0, v: 0.4, ease: { type: "spring", stiffness: 220, damping: 14, mass: 1 } },
          { t: 700, v: 1 },
        ],
      },
      {
        id: `${kind}-tile-opacity`,
        target: `${kind}-tile`,
        property: "opacity",
        keyframes: [
          { t: 0, v: 0, ease: "easeOut" },
          { t: 300, v: 1 },
        ],
      },
    ],
  })),
  {
    id: "scroll",
    name: "Scroll",
    // The card only holds the layers that move, so its own position doesn't change as it plays.
    trigger: { type: "scroll", target: CARDS.scroll.id, start: [0, 1], end: [1, 0] },
    markers: [],
    tracks: [
      {
        id: "scroll-dot-x",
        target: "scroll-dot",
        property: "x",
        keyframes: [
          { t: 0, v: 0 },
          { t: 1000, v: 304 },
        ],
      },
      {
        id: "scroll-gear-rotate",
        target: "scroll-gear",
        property: "rotate",
        keyframes: [
          { t: 0, v: 0 },
          { t: 1000, v: 360 },
        ],
      },
    ],
  },
];

export const tourTriggers = {
  schemaVersion: 10,
  project: { name: "Tour: Triggers", ...CANVAS },
  elements,
  timelines,
} satisfies ProjectInput;
