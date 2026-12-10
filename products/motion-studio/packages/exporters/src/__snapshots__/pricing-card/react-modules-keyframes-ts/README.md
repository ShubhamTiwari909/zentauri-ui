# Pricing card

Exported from Motion Studio: a React component, styled with CSS Modules, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it; when the component mounts, a script plays the triggered timelines, and removes their listeners on unmount.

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

1. Copy `src/PricingCard.tsx`, `src/PricingCard.module.css` and `src/PricingCard.animation.css`.
2. Your bundler needs CSS Modules, which Vite and most other bundlers support.

```jsx
import PricingCard from "./PricingCard";

export default function Page() {
  return <PricingCard />;
}
```

## Files

- `src/PricingCard.tsx`: The component. It plays on mount and cleans up on unmount.
- `src/PricingCard.module.css`: The component's CSS module: one class per element, local to the component.
- `src/PricingCard.animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `src/main.tsx`: Renders the component into the page.
- `src/index.css`: Centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with React.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
