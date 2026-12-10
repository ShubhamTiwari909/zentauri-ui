# Shape shift

Exported from Motion Studio: a React component, styled with CSS Modules, animated with GSAP 3.15.1, written in TypeScript. It starts when the component mounts. On unmount, `useGSAP` reverts every style it set and its listeners are removed.

## What plays

- **Intro** plays once on load.
- **Story** pins the animation to the top of the window for 2 windows of scroll, and plays across them.

The page gives the animation a window's height of room above and below, so it can scroll in and out.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install gsap@3.15.1 @gsap/react@2.1.2`
2. Copy `src/ShapeShift.tsx` and `src/ShapeShift.module.css`.
3. Your bundler needs CSS Modules, which Vite and most other bundlers support.

```jsx
import ShapeShift from "./ShapeShift";

export default function Page() {
  return <ShapeShift />;
}
```

## Files

- `src/ShapeShift.tsx`: The component. It plays on mount and cleans up on unmount.
- `src/ShapeShift.module.css`: The component's CSS module: one class per element, local to the component.
- `src/main.tsx`: Renders the component into the page.
- `src/index.css`: Centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with React.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
