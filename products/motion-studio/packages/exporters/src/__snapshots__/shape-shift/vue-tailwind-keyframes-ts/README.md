# Shape shift

Exported from Motion Studio: a Vue component, styled with Tailwind CSS v4 utility classes, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it; when the component mounts, a script plays the triggered timelines, and removes their listeners on unmount.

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

1. Copy `src/ShapeShift.vue`, `src/ShapeShift.animation.css` and `src/scripts/shape-shift.ts`.
2. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

```vue
<script setup>
import ShapeShift from "./ShapeShift.vue";
</script>

<template>
  <ShapeShift />
</template>
```

## Files

- `src/scripts/shape-shift.ts`: The script that plays the hover, click, scroll and in-view timelines, whose CSS animations wait paused. It exports `play(stage)`, which returns what stops it.
- `src/ShapeShift.animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `src/ShapeShift.vue`: The component, styled with Tailwind utility classes. It plays once mounted and stops before unmounting.
- `src/main.ts`: Mounts the component into the page.
- `src/index.css`: Loads Tailwind and centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with Vue and Tailwind.
- `tsconfig.json`: TypeScript settings, strict. vue-tsc checks the components too.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
