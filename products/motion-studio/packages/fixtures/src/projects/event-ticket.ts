import type { ProjectInput } from "@motion-studio/core";

/**
 * Sample project: an event ticket that swings into place. It uses the whole style batch, so
 * every export target is tested against it: a tilted group, linear and radial gradients, box,
 * inset and text shadows, a dashed border, per-corner radius, font stacks, letter spacing,
 * centred multi-line text, and a fill colour animation. Schema v6 adds uppercase and italic
 * text, text centred down its box, a per-side border with an outline, a blurred glow that
 * screens over the backdrop, a translucent seat pill with a backdrop blur, and a title whose
 * letters fade in one after another.
 */
export const eventTicket = {
  schemaVersion: 10,
  project: { name: "Event ticket", width: 1440, height: 900 },
  elements: [
    {
      id: "backdrop",
      name: "Backdrop",
      type: "rect",
      frame: { x: 0, y: 0, width: 1440, height: 900 },
      style: {
        backgroundColor: "#1d1b3a",
        gradient: {
          type: "linear",
          angle: 135,
          stops: [
            { color: "#1d1b3a", at: 0 },
            { color: "#3b2f6b", at: 1 },
          ],
        },
      },
    },
    {
      id: "glow",
      name: "Glow",
      type: "ellipse",
      frame: { x: 860, y: 40, width: 520, height: 520 },
      style: {
        gradient: {
          type: "radial",
          angle: 180,
          stops: [
            { color: "#ff9a5a99", at: 0 },
            { color: "#ff9a5a00", at: 0.7 },
          ],
        },
        blendMode: "screen",
        filter: { blur: 24 },
      },
    },
    {
      id: "ticket",
      name: "Ticket",
      type: "group",
      frame: { x: 420, y: 210, width: 600, height: 480, rotation: -4 },
    },
    {
      id: "stub",
      name: "Stub",
      type: "rect",
      parentId: "ticket",
      frame: { x: 0, y: 0, width: 600, height: 480 },
      style: {
        backgroundColor: "#fff8ef",
        borderRadius: [32, 32, 12, 12],
        // A thicker edge on the left, in its own colour, and a dashed outline around it all.
        borderWidth: [2, 2, 2, 10],
        borderColor: ["#e8dccb", "#e8dccb", "#e8dccb", "#ff8a5c"],
        outline: { width: 2, color: "#ffffff66", style: "dashed", offset: 8 },
        shadows: [{ x: 0, y: 24, blur: 48, spread: -12, color: "#0b0a1a66" }],
      },
    },
    {
      id: "perforation",
      name: "Perforation",
      type: "rect",
      parentId: "ticket",
      frame: { x: 32, y: 330, width: 536, height: 4 },
      style: { borderWidth: 2, borderStyle: "dashed", borderColor: "#c9b8a3" },
    },
    {
      id: "eyebrow",
      name: "Admit one",
      type: "text",
      parentId: "ticket",
      content: "Admit one",
      frame: { x: 0, y: 48, width: 600, height: 24 },
      style: {
        fontFamily: "mono",
        fontSize: 18,
        fontWeight: 700,
        letterSpacing: 0.3,
        textAlign: "center",
        textTransform: "uppercase",
        color: "#8a6f52",
      },
    },
    {
      id: "title",
      name: "Title",
      type: "text",
      parentId: "ticket",
      content: "Night\nGarden",
      frame: { x: 40, y: 96, width: 520, height: 180 },
      style: {
        fontFamily: "serif",
        fontSize: 88,
        fontWeight: 700,
        lineHeight: 0.95,
        letterSpacing: -0.02,
        textAlign: "center",
        color: "#241b3d",
        shadows: [{ x: 0, y: 3, blur: 0, spread: 0, color: "#ffb38a" }],
      },
    },
    {
      id: "details",
      name: "Details",
      type: "text",
      parentId: "ticket",
      content: "Sat 14 Feb · Gate 3",
      frame: { x: 40, y: 360, width: 520, height: 32 },
      style: {
        fontFamily: "geometric",
        fontSize: 24,
        fontWeight: 500,
        fontStyle: "italic",
        textAlign: "center",
        color: "#5b4a6b",
      },
    },
    {
      id: "seat",
      name: "Seat pill",
      type: "rect",
      parentId: "ticket",
      frame: { x: 220, y: 408, width: 160, height: 48 },
      style: {
        backgroundColor: "#241b3dcc",
        backdropBlur: 6,
        borderRadius: 24,
        shadows: [{ x: 0, y: -3, blur: 0, spread: 0, color: "#00000033", inset: true }],
      },
    },
    {
      id: "seat-label",
      name: "Seat",
      type: "text",
      parentId: "ticket",
      content: "Seat 12A",
      frame: { x: 220, y: 408, width: 160, height: 48 },
      style: {
        fontSize: 20,
        fontWeight: 700,
        textAlign: "center",
        verticalAlign: "middle",
        color: "#ffffff",
      },
    },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      markers: [{ id: "landed", t: 900, label: "Landed" }],
      tracks: [
        {
          id: "glow-scale",
          target: "glow",
          property: "scale",
          keyframes: [
            { t: 0, v: 0.6, ease: "easeOut" },
            { t: 1200, v: 1 },
          ],
        },
        {
          id: "glow-opacity",
          target: "glow",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0, ease: "easeOut" },
            { t: 800, v: 1 },
          ],
        },
        {
          id: "ticket-y",
          target: "ticket",
          property: "y",
          keyframes: [
            { t: 0, v: 120, ease: [0.16, 1, 0.3, 1] },
            { t: 800, v: 0 },
          ],
        },
        {
          id: "ticket-opacity",
          target: "ticket",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0, ease: "easeOut" },
            { t: 400, v: 1 },
          ],
        },
        {
          // Adds to the ticket's static −4° tilt: it swings from +4° down to −4°.
          id: "ticket-rotate",
          target: "ticket",
          property: "rotate",
          keyframes: [
            { t: 0, v: 8, ease: "easeOut" },
            { t: 900, v: 0 },
          ],
        },
        {
          id: "title-y",
          target: "title",
          property: "y",
          keyframes: [
            { t: 300, v: 16, ease: "easeOut" },
            { t: 800, v: 0 },
          ],
        },
        {
          // Schema v6: the title's letters fade in one after another, across its two lines.
          id: "title-letters",
          target: "title",
          property: "opacity",
          stagger: { each: 40, from: "first", by: "letter" },
          keyframes: [
            { t: 300, v: 0, ease: "easeOut" },
            { t: 600, v: 1 },
          ],
        },
        {
          id: "eyebrow-opacity",
          target: "eyebrow",
          property: "opacity",
          keyframes: [
            { t: 400, v: 0, ease: "linear" },
            { t: 700, v: 1 },
          ],
        },
        {
          id: "seat-scale",
          target: "seat",
          property: "scale",
          keyframes: [
            { t: 700, v: 0, ease: "easeOut" },
            { t: 1000, v: 1 },
          ],
        },
        {
          id: "seat-fill",
          target: "seat",
          property: "backgroundColor",
          keyframes: [
            { t: 1000, v: "#241b3d", ease: "easeInOut" },
            { t: 1400, v: "#ff6a3d" },
          ],
        },
        {
          id: "seat-label-opacity",
          target: "seat-label",
          property: "opacity",
          keyframes: [
            { t: 850, v: 0, ease: "easeOut" },
            { t: 1050, v: 1 },
          ],
        },
      ],
    },
  ],
} satisfies ProjectInput;
