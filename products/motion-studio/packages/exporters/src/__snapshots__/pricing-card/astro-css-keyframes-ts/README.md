# Pricing card

Exported from Motion Studio: an Astro component, styled with plain CSS, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it; the script plays the triggered timelines, and `destroy()` removes their listeners.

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

1. Copy `src/components/PricingCard.astro`, `src/components/PricingCard.animation.css` and `src/scripts/pricing-card.ts`.

```astro
---
import PricingCard from "../components/PricingCard.astro";
---

<PricingCard />
```

## Files

- `src/scripts/pricing-card.ts`: The script that plays the hover, click, scroll and in-view timelines, whose CSS animations wait paused. The component loads it; it exports `destroy()`.
- `src/components/PricingCard.animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `src/components/PricingCard.astro`: The component: the markup, its scoped styles and the script that plays it, with the stylesheet it plays from.
- `src/pages/index.astro`: The page, which renders the component.
- `astro.config.ts`: Astro's settings (the defaults).
- `tsconfig.json`: TypeScript settings: Astro's strict preset.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
