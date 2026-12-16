import type { ProjectInput } from "@motion-studio/core";
import { CANVAS, header, headerTracks, label, TOUR, type ElementInput } from "./shared";

/**
 * Tour: static styles. Twelve cards, each showing a style setting: gradients, shadows,
 * borders, outlines, corners, blend modes, backdrop blur, filters, type, text boxes and image
 * fit. The cards sit in one group that fades in on load. The backdrop is locked, and one layer
 * is hidden: both show in the Layers panel.
 */

/** A small landscape, wider than tall, so the image fits look different. */
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120">`,
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c8cff"/><stop offset="1" stop-color="#ffc3a0"/></linearGradient></defs>`,
    `<rect width="240" height="120" fill="url(#sky)"/>`,
    `<circle cx="180" cy="40" r="18" fill="#fff4c2"/>`,
    `<path d="M0 120 L 0 80 Q 60 40 120 78 T 240 70 L 240 120 Z" fill="#3ecf8e"/>`,
    `<path d="M0 120 L 0 98 Q 80 72 160 100 T 240 96 L 240 120 Z" fill="#1f8a5b"/>`,
    `</svg>`,
  ].join(""),
)}`;

const CARD = { width: 288, height: 200 };
const GALLERY = { x: 96, y: 172 };
/** Where the demo sits inside a card, below its label. */
const AREA = { x: 24, y: 86, width: CARD.width - 48, height: 96 };

type Demo = { id: string; name: string; setting: string; layers: ElementInput[] };

/** A swatch filling a card's demo area, or a centred one of a given size. */
const swatch = (
  id: string,
  name: string,
  style: NonNullable<ElementInput["style"]>,
  size?: { width: number; height: number },
  type: "rect" | "ellipse" = "rect",
): ElementInput => {
  const width = size?.width ?? AREA.width;
  const height = size?.height ?? AREA.height;
  return {
    id,
    name,
    type,
    frame: {
      x: AREA.x + (AREA.width - width) / 2,
      y: AREA.y + (AREA.height - height) / 2,
      width,
      height,
    },
    style,
  };
};

const DEMOS: Demo[] = [
  {
    id: "linear",
    name: "Linear gradient",
    setting: "gradient: linear, 135°",
    layers: [
      swatch("linear-swatch", "Linear gradient swatch", {
        borderRadius: 14,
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
    ],
  },
  {
    id: "radial",
    name: "Radial gradient",
    setting: "gradient: radial",
    layers: [
      swatch(
        "radial-swatch",
        "Radial gradient swatch",
        {
          gradient: {
            type: "radial",
            stops: [
              { color: "#ffffff", at: 0 },
              { color: TOUR.accent, at: 0.55 },
              { color: TOUR.card, at: 1 },
            ],
          },
        },
        { width: 96, height: 96 },
        "ellipse",
      ),
    ],
  },
  {
    id: "shadows",
    name: "Shadows",
    setting: "shadows: drop + inset",
    layers: [
      swatch(
        "shadows-swatch",
        "Shadowed swatch",
        {
          backgroundColor: "#262c3e",
          borderRadius: 16,
          shadows: [
            { x: 0, y: 14, blur: 28, spread: -6, color: "#000000aa" },
            { x: 0, y: 0, blur: 18, spread: 0, color: "#7c8cff99", inset: true },
          ],
        },
        { width: 160, height: 80 },
      ),
    ],
  },
  {
    id: "borders",
    name: "Borders per side",
    setting: "borderWidth: [2, 6, 10, 4]",
    layers: [
      swatch(
        "borders-swatch",
        "Bordered swatch",
        {
          backgroundColor: "#262c3e",
          borderWidth: [2, 6, 10, 4],
          borderColor: [TOUR.warm, TOUR.accent, TOUR.green, TOUR.pink],
          borderStyle: "solid",
        },
        { width: 160, height: 80 },
      ),
    ],
  },
  {
    id: "outline",
    name: "Outline",
    setting: "outline: dashed, offset 6",
    layers: [
      swatch(
        "outline-swatch",
        "Outlined swatch",
        {
          backgroundColor: TOUR.accent,
          borderRadius: 12,
          outline: { width: 3, color: TOUR.warm, style: "dashed", offset: 6 },
        },
        { width: 140, height: 64 },
      ),
    ],
  },
  {
    id: "corners",
    name: "Corners and rotation",
    setting: "borderRadius: [40, 8, 40, 8]",
    layers: [
      {
        ...swatch(
          "corners-swatch",
          "Rounded swatch",
          { backgroundColor: TOUR.green, borderRadius: [40, 8, 40, 8] },
          { width: 120, height: 72 },
        ),
        frame: {
          x: AREA.x + (AREA.width - 120) / 2,
          y: AREA.y + (AREA.height - 72) / 2,
          width: 120,
          height: 72,
          rotation: 12,
        },
      },
    ],
  },
  {
    id: "blend",
    name: "Blend mode",
    setting: 'blendMode: "screen"',
    layers: [
      {
        id: "blend-under",
        name: "Circle underneath",
        type: "ellipse",
        frame: { x: AREA.x + 52, y: AREA.y + 6, width: 84, height: 84 },
        style: { backgroundColor: TOUR.warm },
      },
      {
        id: "blend-over",
        name: "Screened circle",
        type: "ellipse",
        frame: { x: AREA.x + 104, y: AREA.y + 6, width: 84, height: 84 },
        style: { backgroundColor: TOUR.accent, blendMode: "screen" },
      },
    ],
  },
  {
    id: "frosted",
    name: "Backdrop blur",
    setting: "backdropBlur: 10",
    layers: [
      {
        id: "frosted-blob",
        name: "Blob behind",
        type: "ellipse",
        frame: { x: AREA.x + 20, y: AREA.y + 8, width: 80, height: 80 },
        style: { backgroundColor: TOUR.pink },
      },
      {
        id: "frosted-blob-2",
        name: "Second blob behind",
        type: "ellipse",
        frame: { x: AREA.x + 130, y: AREA.y + 20, width: 72, height: 72 },
        style: { backgroundColor: TOUR.green },
      },
      {
        id: "frosted-glass",
        name: "Frosted glass",
        type: "rect",
        frame: { x: AREA.x + 50, y: AREA.y + 24, width: 140, height: 56 },
        style: {
          backgroundColor: "#ffffff22",
          borderRadius: 12,
          borderWidth: 1,
          borderColor: "#ffffff44",
          backdropBlur: 10,
        },
      },
    ],
  },
  {
    id: "filters",
    name: "Filters",
    setting: "contrast 1.3, saturate 1.8",
    layers: [
      {
        id: "filters-plain",
        name: "Picture without filters",
        type: "image",
        src: PICTURE,
        alt: "A landscape with green hills and a pale sun",
        frame: { x: AREA.x, y: AREA.y + 12, width: 112, height: 72 },
        style: { borderRadius: 10 },
      },
      {
        id: "filters-picture",
        name: "Filtered picture",
        type: "image",
        src: PICTURE,
        alt: "The same landscape, more vivid",
        frame: { x: AREA.x + 128, y: AREA.y + 12, width: 112, height: 72 },
        style: { borderRadius: 10, filter: { contrast: 1.3, saturate: 1.8 } },
      },
    ],
  },
  {
    id: "type",
    name: "Type",
    setting: "serif, italic, uppercase",
    layers: [
      {
        id: "type-serif",
        name: "Serif italic",
        type: "text",
        content: "Serif, italic, underlined",
        frame: { x: AREA.x, y: AREA.y + 4, width: AREA.width, height: 36 },
        style: {
          fontFamily: "serif",
          fontStyle: "italic",
          textDecoration: "underline",
          fontSize: 24,
          color: TOUR.ink,
        },
      },
      {
        id: "type-caps",
        name: "Spaced capitals",
        type: "text",
        content: "rounded capitals",
        frame: { x: AREA.x, y: AREA.y + 52, width: AREA.width, height: 32 },
        style: {
          fontFamily: "rounded",
          textTransform: "uppercase",
          letterSpacing: 0.12,
          fontSize: 16,
          fontWeight: 700,
          color: TOUR.warm,
        },
      },
    ],
  },
  {
    id: "textbox",
    name: "Text box",
    setting: "padding 12, right, bottom",
    layers: [
      {
        id: "textbox-text",
        name: "Aligned text",
        type: "text",
        content: "Text sits in its box,\nright and at the bottom.",
        frame: { x: AREA.x, y: AREA.y, width: AREA.width, height: AREA.height },
        style: {
          padding: 12,
          textAlign: "right",
          verticalAlign: "bottom",
          lineHeight: 1.4,
          fontSize: 16,
          color: TOUR.ink,
          backgroundColor: "#ffffff10",
          borderRadius: 10,
        },
      },
    ],
  },
  {
    id: "fit",
    name: "Image fit",
    setting: "cover · contain · fill",
    layers: (["cover", "contain", "fill"] as const).map((fit, i): ElementInput => ({
      id: `fit-${fit}`,
      name: `Picture, ${fit}`,
      type: "image",
      src: PICTURE,
      alt: `The landscape, ${fit === "cover" ? "cropped to fill its box" : fit === "contain" ? "shown whole inside its box" : "stretched to its box"}`,
      frame: { x: AREA.x + i * 84, y: AREA.y + 8, width: 72, height: 80 },
      style: {
        objectFit: fit,
        ...(fit === "cover" && { objectPosition: [0.8, 0.5] }),
        backgroundColor: "#ffffff10",
        borderRadius: 8,
      },
    })),
  },
];

const elements: ElementInput[] = [
  ...header(
    "Tour: Styles",
    "Static styles: select a layer to see its settings in the inspector. The backdrop is locked and one layer is hidden.",
  ),
  {
    id: "gallery",
    name: "Gallery",
    type: "group",
    frame: { ...GALLERY, width: 4 * CARD.width + 3 * 24, height: 3 * CARD.height + 2 * 24 },
  },
  ...DEMOS.flatMap((demo, i): ElementInput[] => {
    const x = (i % 4) * (CARD.width + 24);
    const y = Math.floor(i / 4) * (CARD.height + 24);
    const cardId = `${demo.id}-card`;
    return [
      {
        id: cardId,
        name: demo.name,
        type: "group",
        parentId: "gallery",
        frame: { x, y, ...CARD },
      },
      {
        id: `${demo.id}-bg`,
        name: `${demo.name} background`,
        type: "rect",
        parentId: cardId,
        frame: { x: 0, y: 0, ...CARD },
        style: { backgroundColor: TOUR.card, borderRadius: 18 },
      },
      ...label(demo.id, 24, 18, demo.name, demo.setting, CARD.width - 48, cardId),
      ...demo.layers.map((layer) => ({ ...layer, parentId: cardId })),
    ];
  }),
  {
    // Hidden layers aren't drawn and are left out of exports; show it in the Layers panel.
    id: "hidden-note",
    name: "Hidden layer",
    type: "text",
    hidden: true,
    content: "You found the hidden layer.",
    frame: { x: 96, y: 846, width: 600, height: 28 },
    style: { fontSize: 18, color: TOUR.warm },
  },
];

export const tourStyles = {
  schemaVersion: 10,
  project: { name: "Tour: Styles", ...CANVAS },
  elements,
  timelines: [
    {
      id: "load",
      name: "On load",
      trigger: { type: "load" },
      markers: [],
      tracks: [
        ...headerTracks,
        {
          id: "gallery-opacity",
          target: "gallery",
          property: "opacity",
          keyframes: [
            { t: 200, v: 0, ease: "easeOut" },
            { t: 700, v: 1 },
          ],
        },
        {
          id: "gallery-y",
          target: "gallery",
          property: "y",
          keyframes: [
            { t: 200, v: 24, ease: "easeOut" },
            { t: 800, v: 0 },
          ],
        },
      ],
    },
  ],
} satisfies ProjectInput;
