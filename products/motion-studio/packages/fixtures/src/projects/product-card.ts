import type { ProjectInput } from "@motion-studio/core";

/** The product shot: a drawn shoe, embedded as an SVG data URL as an imported image would be. */
const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">`,
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9d6ff"/><stop offset="1" stop-color="#eef1f6"/></linearGradient></defs>`,
    `<rect width="600" height="400" fill="url(#sky)"/>`,
    `<ellipse cx="300" cy="318" rx="190" ry="18" fill="#10131a" opacity=".12"/>`,
    `<path d="M120 290C130 240 170 200 230 190L300 150C330 135 360 150 370 175L380 205C430 215 470 235 480 270L482 300H120Z" fill="#2c5cff"/>`,
    `<path d="M118 296H484L478 312C380 318 220 318 124 312Z" fill="#10131a"/>`,
    `<path d="M300 150L318 196M330 144L344 190" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`,
    `</svg>`,
  ].join(""),
)}`;

/**
 * Sample project: a product card that rises, settles its tilt, and pops its price badge. Its photo
 * is an image layer that covers its box around a focal point, with a colour boost, and the old
 * price is struck through (schema v6).
 */
export const productCard = {
  schemaVersion: 11,
  project: { name: "Product card", width: 1440, height: 900 },
  elements: [
    {
      id: "backdrop",
      name: "Backdrop",
      type: "rect",
      frame: { x: 0, y: 0, width: 1440, height: 900 },
      style: { backgroundColor: "#eef1f6" },
    },
    {
      id: "card",
      name: "Card",
      type: "rect",
      frame: { x: 460, y: 140, width: 520, height: 620 },
      style: { backgroundColor: "#ffffff", borderRadius: 24 },
    },
    {
      id: "photo",
      name: "Photo",
      type: "image",
      src: PHOTO,
      alt: "A blue trail running shoe on a pale blue background",
      frame: { x: 492, y: 172, width: 456, height: 300 },
      style: {
        borderRadius: 16,
        objectFit: "cover",
        objectPosition: [0.5, 0.65],
        filter: { saturate: 1.15, brightness: 1.05 },
      },
    },
    {
      id: "title",
      name: "Title",
      type: "text",
      content: "Trail Runner 3",
      frame: { x: 492, y: 504, width: 360, height: 48 },
      style: { fontSize: 40, fontWeight: 800, color: "#10131a" },
    },
    {
      id: "was-price",
      name: "Old price",
      type: "text",
      content: "$159",
      frame: { x: 492, y: 568, width: 120, height: 32 },
      style: { fontSize: 22, fontWeight: 500, color: "#8b93a5", textDecoration: "line-through" },
    },
    {
      id: "badge",
      name: "Price badge",
      type: "ellipse",
      frame: { x: 836, y: 584, width: 112, height: 112 },
      style: { backgroundColor: "#ff5a3c" },
    },
    {
      id: "price",
      name: "Price",
      type: "text",
      content: "$129",
      frame: { x: 852, y: 622, width: 80, height: 36 },
      style: { fontSize: 28, fontWeight: 800, color: "#ffffff" },
    },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      tracks: [
        {
          id: "card-y",
          target: "card",
          property: "y",
          keyframes: [
            { t: 0, v: 80, ease: [0.16, 1, 0.3, 1] },
            { t: 700, v: 0 },
          ],
        },
        {
          id: "card-opacity",
          target: "card",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0, ease: "easeOut" },
            { t: 400, v: 1 },
          ],
        },
        {
          id: "card-rotate",
          target: "card",
          property: "rotate",
          keyframes: [
            { t: 0, v: -4, ease: "easeOut" },
            { t: 900, v: 0 },
          ],
        },
        {
          id: "photo-y",
          target: "photo",
          property: "y",
          keyframes: [
            { t: 0, v: 80, ease: [0.16, 1, 0.3, 1] },
            { t: 700, v: 0 },
          ],
        },
        {
          id: "photo-rotate",
          target: "photo",
          property: "rotate",
          keyframes: [
            { t: 0, v: -4, ease: "easeOut" },
            { t: 900, v: 0 },
          ],
        },
        {
          id: "photo-opacity",
          target: "photo",
          property: "opacity",
          keyframes: [
            { t: 200, v: 0, ease: "easeOut" },
            { t: 700, v: 1 },
          ],
        },
        {
          // Schema v6: the photo's colour comes up from grey.
          id: "photo-grayscale",
          target: "photo",
          property: "grayscale",
          keyframes: [
            { t: 200, v: 1, ease: "easeInOut" },
            { t: 1000, v: 0 },
          ],
        },
        {
          id: "title-x",
          target: "title",
          property: "x",
          keyframes: [
            { t: 300, v: -24, ease: "easeOut" },
            { t: 800, v: 0 },
          ],
        },
        {
          id: "title-opacity",
          target: "title",
          property: "opacity",
          keyframes: [
            { t: 300, v: 0, ease: "easeOut" },
            { t: 700, v: 1 },
          ],
        },
        {
          id: "badge-scale",
          target: "badge",
          property: "scale",
          keyframes: [
            { t: 600, v: 0, ease: "easeOut" },
            { t: 900, v: 1.15, ease: "easeInOut" },
            { t: 1100, v: 1 },
          ],
        },
        {
          id: "price-opacity",
          target: "price",
          property: "opacity",
          keyframes: [
            { t: 750, v: 0, ease: "easeOut" },
            { t: 1000, v: 1 },
          ],
        },
      ],
    },
  ],
} satisfies ProjectInput;
