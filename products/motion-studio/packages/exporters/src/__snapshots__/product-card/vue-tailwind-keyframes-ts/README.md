# Product card

Exported from Motion Studio: a Vue component, styled with Tailwind CSS v4 utility classes, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it once on load, with no script.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Copy `src/ProductCard.vue` and `src/ProductCard.animation.css`.
2. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

```vue
<script setup>
import ProductCard from "./ProductCard.vue";
</script>

<template>
  <ProductCard />
</template>
```

## Files

- `src/ProductCard.animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `src/ProductCard.vue`: The component, styled with Tailwind utility classes. It imports the stylesheet that plays it.
- `src/main.ts`: Mounts the component into the page.
- `src/index.css`: Loads Tailwind and centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with Vue and Tailwind.
- `tsconfig.json`: TypeScript settings, strict. vue-tsc checks the components too.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
