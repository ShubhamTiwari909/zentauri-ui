# Loading dots

Exported from Motion Studio: a Vue component, styled with plain CSS, animated with Motion 15.0.1, written in JavaScript. It plays when the component mounts, and on unmount stops and returns elements to their starting state.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install motion@15.0.1`
2. Copy `src/LoadingDots.vue` and `src/scripts/loading-dots.js`.

```vue
<script setup>
import LoadingDots from "./LoadingDots.vue";
</script>

<template>
  <LoadingDots />
</template>
```

## Files

- `src/scripts/loading-dots.js`: The animation, an ES module. It exports `play(stage)`, which returns what stops it.
- `src/LoadingDots.vue`: The component, with its scoped styles. It plays once mounted and stops before unmounting.
- `src/main.js`: Mounts the component into the page.
- `src/index.css`: Centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.js`: Vite, with Vue.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
