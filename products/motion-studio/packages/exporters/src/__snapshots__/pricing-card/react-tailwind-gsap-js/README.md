# Pricing card

Exported from Motion Studio: a React component, styled with Tailwind CSS v4 utility classes, animated with GSAP 3.15.1, written in JavaScript. It starts when the component mounts. On unmount, `useGSAP` reverts every style it set and its listeners are removed.

## What plays

- **Intro** plays once on load.
- **Lift** plays while the pointer is over Plan card, and reverses when it leaves.
- **Choose** plays when Choose plan is clicked, and back on the next click. Enter and Space press it too.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install gsap@3.15.1 @gsap/react@2.1.2`
2. Copy `src/PricingCard.jsx`.
3. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

```jsx
import PricingCard from "./PricingCard";

export default function Page() {
  return <PricingCard />;
}
```

## Files

- `src/PricingCard.jsx`: The component, styled with Tailwind utility classes. It plays on mount and cleans up on unmount.
- `src/main.jsx`: Renders the component into the page.
- `src/index.css`: Loads Tailwind and centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.js`: Vite, with React and Tailwind.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
