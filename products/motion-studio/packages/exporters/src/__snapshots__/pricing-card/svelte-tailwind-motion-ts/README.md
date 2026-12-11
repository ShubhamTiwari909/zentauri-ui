# Pricing card

Exported from Motion Studio: a Svelte component, styled with Tailwind CSS v4 utility classes, animated with Motion 15.0.1, written in TypeScript. It starts when the component mounts. On unmount it stops every timeline, removes its listeners and returns elements to their starting state.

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
2. Copy `src/PricingCard.svelte` and `src/scripts/pricing-card.ts`.
3. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

```svelte
<script>
  import PricingCard from "./PricingCard.svelte";
</script>

<PricingCard />
```

## Files

- `src/scripts/pricing-card.ts`: The animation, an ES module. It exports `play(stage)`, which returns what stops it.
- `src/PricingCard.svelte`: The component, styled with Tailwind utility classes. It plays once mounted and stops when it goes.
- `src/main.ts`: Mounts the component into the page.
- `src/index.css`: Loads Tailwind and centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with Svelte and Tailwind.
- `tsconfig.json`: TypeScript settings, strict. svelte-check checks the components too.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
