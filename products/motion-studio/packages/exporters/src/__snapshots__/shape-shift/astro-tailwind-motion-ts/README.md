# Shape shift

Exported from Motion Studio: an Astro component, styled with Tailwind CSS v4 utility classes, animated with Motion 15.0.1, written in TypeScript. `destroy()` stops every timeline, removes its listeners and returns elements to their starting state.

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

1. Install the engine: `npm install motion@15.0.1`
2. Copy `src/components/ShapeShift.astro` and `src/scripts/shape-shift.ts`.
3. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

```astro
---
import ShapeShift from "../components/ShapeShift.astro";
---

<ShapeShift />
```

## Files

- `src/scripts/shape-shift.ts`: The animation, an ES module the component loads. It exports `timeline` and `destroy()`.
- `src/components/ShapeShift.astro`: The component: the markup, styled with Tailwind utility classes, and the script that plays it.
- `src/pages/index.astro`: The page, which renders the component.
- `src/styles/global.css`: Loads Tailwind and centres the animation in the window.
- `astro.config.ts`: Astro, with Tailwind.
- `tsconfig.json`: TypeScript settings: Astro's strict preset.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
