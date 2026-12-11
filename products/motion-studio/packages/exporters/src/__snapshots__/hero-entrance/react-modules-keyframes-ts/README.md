# Hero entrance

Exported from Motion Studio: a React component, styled with CSS Modules, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it once on load, with no script.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Copy `src/HeroEntrance.tsx`, `src/HeroEntrance.module.css` and `src/HeroEntrance.animation.css`.
2. Your bundler needs CSS Modules, which Vite and most other bundlers support.

```jsx
import HeroEntrance from "./HeroEntrance";

export default function Page() {
  return <HeroEntrance />;
}
```

## Files

- `src/HeroEntrance.tsx`: The component. It imports the stylesheet that plays it.
- `src/HeroEntrance.module.css`: The component's CSS module: one class per element, local to the component.
- `src/HeroEntrance.animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `src/main.tsx`: Renders the component into the page.
- `src/index.css`: Centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with React.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
