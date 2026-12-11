# Loading dots

Exported from Motion Studio: a Vue component, styled with plain CSS, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it once on load, with no script.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Copy `src/LoadingDots.vue` and `src/LoadingDots.animation.css`.

```vue
<script setup>
import LoadingDots from "./LoadingDots.vue";
</script>

<template>
  <LoadingDots />
</template>
```

## Files

- `src/LoadingDots.animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `src/LoadingDots.vue`: The component, with its scoped styles. It imports the stylesheet that plays it.
- `src/main.ts`: Mounts the component into the page.
- `src/index.css`: Centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with Vue.
- `tsconfig.json`: TypeScript settings, strict. vue-tsc checks the components too.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
