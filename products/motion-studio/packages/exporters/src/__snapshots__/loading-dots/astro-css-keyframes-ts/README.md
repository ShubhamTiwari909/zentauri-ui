# Loading dots

Exported from Motion Studio: an Astro component, styled with plain CSS, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it once on load, with no script.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Copy `src/components/LoadingDots.astro` and `src/components/LoadingDots.animation.css`.

```astro
---
import LoadingDots from "../components/LoadingDots.astro";
---

<LoadingDots />
```

## Files

- `src/components/LoadingDots.animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `src/components/LoadingDots.astro`: The component: the markup, its scoped styles and the stylesheet that plays it.
- `src/pages/index.astro`: The page, which renders the component.
- `astro.config.ts`: Astro's settings (the defaults).
- `tsconfig.json`: TypeScript settings: Astro's strict preset.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
