import type { ProjectInput } from "@motion-studio/core";

/**
 * Sample project: a pricing card that springs in with its features staggered, lifts on hover,
 * and confirms when its button is clicked. It exercises schema v4: springs, stagger over a
 * nested group, a hover timeline and a click timeline that toggles.
 */
export const pricingCard = {
  schemaVersion: 10,
  project: { name: "Pricing card", width: 1440, height: 900 },
  elements: [
    {
      id: "backdrop",
      name: "Backdrop",
      type: "rect",
      frame: { x: 0, y: 0, width: 1440, height: 900 },
      style: { backgroundColor: "#efe9df" },
    },
    {
      id: "glow",
      name: "Glow",
      type: "ellipse",
      frame: { x: 470, y: 120, width: 500, height: 660 },
      style: {
        gradient: {
          type: "radial",
          angle: 180,
          stops: [
            { color: "#ff9a5a66", at: 0 },
            { color: "#ff9a5a00", at: 0.7 },
          ],
        },
      },
    },
    {
      id: "plan",
      name: "Plan card",
      type: "group",
      frame: { x: 520, y: 170, width: 400, height: 560 },
    },
    {
      id: "surface",
      name: "Surface",
      type: "rect",
      parentId: "plan",
      frame: { x: 0, y: 0, width: 400, height: 560 },
      style: {
        backgroundColor: "#ffffff",
        borderRadius: 28,
        shadows: [{ x: 0, y: 24, blur: 48, spread: -16, color: "#2b1d0f33" }],
      },
    },
    {
      id: "eyebrow",
      name: "Eyebrow",
      type: "text",
      parentId: "plan",
      content: "STUDIO",
      frame: { x: 40, y: 40, width: 320, height: 20 },
      style: {
        fontFamily: "mono",
        fontSize: 14,
        fontWeight: 700,
        letterSpacing: 0.24,
        color: "#8a6f52",
      },
    },
    {
      id: "title",
      name: "Title",
      type: "text",
      parentId: "plan",
      content: "Studio plan",
      frame: { x: 40, y: 68, width: 320, height: 56 },
      style: { fontFamily: "serif", fontSize: 44, fontWeight: 700, color: "#1f1a14" },
    },
    {
      id: "price",
      name: "Price",
      type: "text",
      parentId: "plan",
      content: "$24 / month",
      frame: { x: 40, y: 128, width: 320, height: 30 },
      style: { fontSize: 22, fontWeight: 500, color: "#5b5348" },
    },
    {
      id: "features",
      name: "Features",
      type: "group",
      parentId: "plan",
      frame: { x: 40, y: 196, width: 320, height: 128 },
    },
    {
      id: "feature-projects",
      name: "Unlimited projects",
      type: "text",
      parentId: "features",
      content: "✓  Unlimited projects",
      frame: { x: 0, y: 0, width: 320, height: 32 },
      style: { fontSize: 20, color: "#1f1a14" },
    },
    {
      id: "feature-exports",
      name: "Every export target",
      type: "text",
      parentId: "features",
      content: "✓  Every export target",
      frame: { x: 0, y: 48, width: 320, height: 32 },
      style: { fontSize: 20, color: "#1f1a14" },
    },
    {
      id: "feature-motion",
      name: "Springs and triggers",
      type: "text",
      parentId: "features",
      content: "✓  Springs, stagger and triggers",
      frame: { x: 0, y: 96, width: 320, height: 32 },
      style: { fontSize: 20, color: "#1f1a14" },
    },
    {
      id: "button",
      name: "Choose plan",
      type: "group",
      parentId: "plan",
      frame: { x: 40, y: 456, width: 320, height: 64 },
    },
    {
      id: "button-surface",
      name: "Button surface",
      type: "rect",
      parentId: "button",
      frame: { x: 0, y: 0, width: 320, height: 64 },
      style: { backgroundColor: "#1f1a14", borderRadius: 32 },
    },
    {
      id: "button-label",
      name: "Button label",
      type: "text",
      parentId: "button",
      content: "Choose plan",
      frame: { x: 0, y: 0, width: 320, height: 64 },
      style: {
        fontSize: 20,
        fontWeight: 700,
        lineHeight: 3.2,
        textAlign: "center",
        color: "#ffffff",
      },
    },
    {
      id: "check",
      name: "Check",
      type: "ellipse",
      parentId: "button",
      frame: { x: 268, y: 20, width: 24, height: 24 },
      style: { backgroundColor: "#ffffff" },
    },
  ],
  timelines: [
    {
      id: "intro",
      name: "Intro",
      trigger: { type: "load" },
      markers: [{ id: "settled", t: 900, label: "Settled" }],
      tracks: [
        {
          id: "plan-y",
          target: "plan",
          property: "y",
          keyframes: [
            { t: 0, v: 60, ease: { type: "spring", stiffness: 170, damping: 18, mass: 1 } },
            { t: 900, v: 0 },
          ],
        },
        {
          id: "plan-opacity",
          target: "plan",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0, ease: "easeOut" },
            { t: 400, v: 1 },
          ],
        },
        {
          id: "features-opacity",
          target: "features",
          property: "opacity",
          stagger: { each: 90, from: "first" },
          keyframes: [
            { t: 350, v: 0, ease: "easeOut" },
            { t: 650, v: 1 },
          ],
        },
        {
          id: "features-x",
          target: "features",
          property: "x",
          stagger: { each: 90, from: "first" },
          keyframes: [
            { t: 350, v: -16, ease: { type: "spring", stiffness: 300, damping: 22, mass: 1 } },
            { t: 950, v: 0 },
          ],
        },
      ],
    },
    {
      id: "lift",
      name: "Lift",
      trigger: { type: "hover", target: "plan" },
      markers: [],
      tracks: [
        {
          id: "plan-scale",
          target: "plan",
          property: "scale",
          keyframes: [
            { t: 0, v: 1, ease: { type: "spring", stiffness: 260, damping: 20, mass: 1 } },
            { t: 600, v: 1.03 },
          ],
        },
        {
          id: "glow-opacity",
          target: "glow",
          property: "opacity",
          keyframes: [
            { t: 0, v: 0, ease: "easeOut" },
            { t: 300, v: 1 },
          ],
        },
      ],
    },
    {
      id: "choose",
      name: "Choose",
      trigger: { type: "click", target: "button", action: "toggle" },
      markers: [],
      tracks: [
        {
          id: "button-fill",
          target: "button-surface",
          property: "backgroundColor",
          keyframes: [
            { t: 0, v: "#1f1a14", ease: "easeInOut" },
            { t: 300, v: "#2f9e6b" },
          ],
        },
        {
          id: "check-scale",
          target: "check",
          property: "scale",
          keyframes: [
            { t: 100, v: 0, ease: { type: "spring", stiffness: 500, damping: 14, mass: 1 } },
            { t: 700, v: 1 },
          ],
        },
      ],
    },
  ],
} satisfies ProjectInput;
