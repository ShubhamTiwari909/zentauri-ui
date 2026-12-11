# Pricing card

Exported from Motion Studio: an Astro component, styled with plain CSS, animated with Motion 15.0.1, written in TypeScript. `destroy()` stops every timeline, removes its listeners and returns elements to their starting state.

## What plays

- **Intro** plays once on load.
- **Lift** plays while the pointer is over Plan card, and reverses when it leaves.
- **Choose** plays when Choose plan is clicked, and back on the next click. Enter and Space press it too.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install motion@15.0.1`
2. Copy `src/components/PricingCard.astro` and `src/scripts/pricing-card.ts`.

```astro
---
import PricingCard from "../components/PricingCard.astro";
---

<PricingCard />
```

## Files

- `src/scripts/pricing-card.ts`: The animation, an ES module the component loads. It exports `timeline` and `destroy()`.
- `src/components/PricingCard.astro`: The component: the markup, its scoped styles and the script that plays it.
- `src/pages/index.astro`: The page, which renders the component.
- `astro.config.ts`: Astro's settings (the defaults).
- `tsconfig.json`: TypeScript settings: Astro's strict preset.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
