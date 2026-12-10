# Hero entrance

Exported from Motion Studio: an Astro component, styled with plain CSS, animated with Motion 15.0.1, written in TypeScript. It plays once on load. `destroy()` stops it and returns elements to their starting state.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install motion@15.0.1`
2. Copy `src/components/HeroEntrance.astro` and `src/scripts/hero-entrance.ts`.

```astro
---
import HeroEntrance from "../components/HeroEntrance.astro";
---

<HeroEntrance />
```

## Files

- `src/scripts/hero-entrance.ts`: The animation, an ES module the component loads. It exports `timeline` and `destroy()`.
- `src/components/HeroEntrance.astro`: The component: the markup, its scoped styles and the script that plays it.
- `src/pages/index.astro`: The page, which renders the component.
- `astro.config.ts`: Astro's settings (the defaults).
- `tsconfig.json`: TypeScript settings: Astro's strict preset.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
