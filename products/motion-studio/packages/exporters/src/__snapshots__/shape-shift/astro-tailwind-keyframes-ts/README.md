# Shape shift

Exported from Motion Studio: an Astro component, styled with Tailwind CSS v4 utility classes, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it; the script plays the triggered timelines, and `destroy()` removes their listeners.

## What plays

- **Intro** plays once on load.
- **Story** pins the animation to the top of the window for 2 windows of scroll, and plays across them.

The page gives the animation a window's height of room above and below, so it can scroll in and out.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Copy `src/components/ShapeShift.astro`, `src/components/ShapeShift.animation.css` and `src/scripts/shape-shift.ts`.
2. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

```astro
---
import ShapeShift from "../components/ShapeShift.astro";
---

<ShapeShift />
```

## Files

- `src/scripts/shape-shift.ts`: The script that plays the hover, click, scroll and in-view timelines, whose CSS animations wait paused. The component loads it; it exports `destroy()`.
- `src/components/ShapeShift.animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `src/components/ShapeShift.astro`: The component: the markup, styled with Tailwind utility classes, and the script that plays it, with the stylesheet it plays from.
- `src/pages/index.astro`: The page, which renders the component.
- `src/styles/global.css`: Loads Tailwind and centres the animation in the window.
- `astro.config.ts`: Astro, with Tailwind.
- `tsconfig.json`: TypeScript settings: Astro's strict preset.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
