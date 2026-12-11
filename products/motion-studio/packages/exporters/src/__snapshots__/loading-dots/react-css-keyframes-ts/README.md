# Loading dots

Exported from Motion Studio: a React component, styled with plain CSS, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it once on load, with no script.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Copy `src/LoadingDots.tsx`, `src/LoadingDots.css` and `src/LoadingDots.animation.css`.

```jsx
import LoadingDots from "./LoadingDots";

export default function Page() {
  return <LoadingDots />;
}
```

## Files

- `src/LoadingDots.tsx`: The component. It imports the stylesheet that plays it.
- `src/LoadingDots.css`: The component's styles, one class per element.
- `src/LoadingDots.animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `src/main.tsx`: Renders the component into the page.
- `src/index.css`: Centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with React.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
