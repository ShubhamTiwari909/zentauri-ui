# Hero entrance

Exported from Motion Studio: a Vue component, styled with Tailwind CSS v4 utility classes, animated with Motion 15.0.1, written in TypeScript. It plays when the component mounts, and on unmount stops and returns elements to their starting state.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install motion@15.0.1`
2. Copy `src/HeroEntrance.vue` and `src/scripts/hero-entrance.ts`.
3. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

```vue
<script setup>
import HeroEntrance from "./HeroEntrance.vue";
</script>

<template>
  <HeroEntrance />
</template>
```

## Files

- `src/scripts/hero-entrance.ts`: The animation, an ES module. It exports `play(stage)`, which returns what stops it.
- `src/HeroEntrance.vue`: The component, styled with Tailwind utility classes. It plays once mounted and stops before unmounting.
- `src/main.ts`: Mounts the component into the page.
- `src/index.css`: Loads Tailwind and centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with Vue and Tailwind.
- `tsconfig.json`: TypeScript settings, strict. vue-tsc checks the components too.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
