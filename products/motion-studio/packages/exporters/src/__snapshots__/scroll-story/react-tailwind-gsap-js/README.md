# Scroll story

Exported from Motion Studio: a React component, styled with Tailwind CSS v4 utility classes, animated with GSAP 3.15.1, written in JavaScript. It starts when the component mounts. On unmount, `useGSAP` reverts every style it set and its listeners are removed.

## What plays

- **Intro** plays once on load.
- **Chart** follows the page's scroll: it starts when the top of Chart line reaches the bottom of the window, and ends when its middle reaches the middle of the window.
- **Badge** plays while Badge label is in view (less 15% of the window's height at the top and bottom), and reverses when it leaves.

The page gives the animation a window's height of room above and below, so it can scroll in and out.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install gsap@3.15.1 @gsap/react@2.1.2`
2. Copy `src/ScrollStory.jsx`.
3. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

```jsx
import ScrollStory from "./ScrollStory";

export default function Page() {
  return <ScrollStory />;
}
```

## Files

- `src/ScrollStory.jsx`: The component, styled with Tailwind utility classes. It plays on mount and cleans up on unmount.
- `src/main.jsx`: Renders the component into the page.
- `src/index.css`: Loads Tailwind and centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.js`: Vite, with React and Tailwind.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
