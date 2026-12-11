# Loading dots

Exported from Motion Studio: a React component, styled with CSS Modules, animated with Motion 15.0.1, written in TypeScript. It plays when the component mounts and stops on unmount.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install motion@15.0.1`
2. Copy `src/LoadingDots.tsx` and `src/LoadingDots.module.css`.
3. Your bundler needs CSS Modules, which Vite and most other bundlers support.

```jsx
import LoadingDots from "./LoadingDots";

export default function Page() {
  return <LoadingDots />;
}
```

## Files

- `src/LoadingDots.tsx`: The component. It plays on mount and cleans up on unmount.
- `src/LoadingDots.module.css`: The component's CSS module: one class per element, local to the component. It also holds each element's first keyframe.
- `src/main.tsx`: Renders the component into the page.
- `src/index.css`: Centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with React.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
