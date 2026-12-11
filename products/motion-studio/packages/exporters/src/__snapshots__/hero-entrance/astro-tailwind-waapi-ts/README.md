# Hero entrance

Exported from Motion Studio: an Astro component, styled with Tailwind CSS v4 utility classes, animated with the Web Animations API, written in TypeScript. It plays once on load. `destroy()` stops it, and the elements go back to their own styles.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Copy `src/components/HeroEntrance.astro` and `src/scripts/hero-entrance.ts`.
2. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

```astro
---
import HeroEntrance from "../components/HeroEntrance.astro";
---

<HeroEntrance />
```

## Files

- `src/scripts/hero-entrance.ts`: The animation, an ES module the component loads. It exports `timeline` and `destroy()`.
- `src/components/HeroEntrance.astro`: The component: the markup, styled with Tailwind utility classes, and the script that plays it.
- `src/pages/index.astro`: The page, which renders the component.
- `src/styles/global.css`: Loads Tailwind and centres the animation in the window.
- `astro.config.ts`: Astro, with Tailwind.
- `tsconfig.json`: TypeScript settings: Astro's strict preset.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
