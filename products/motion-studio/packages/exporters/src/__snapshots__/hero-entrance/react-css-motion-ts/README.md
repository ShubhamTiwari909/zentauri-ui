# Hero entrance

Exported from Motion Studio: a React component, styled with plain CSS, animated with Motion 15.0.1, written in TypeScript. It plays when the component mounts and stops on unmount.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install motion@15.0.1`
2. Copy `src/HeroEntrance.tsx` and `src/HeroEntrance.css`.

```jsx
import HeroEntrance from "./HeroEntrance";

export default function Page() {
  return <HeroEntrance />;
}
```

## Files

- `src/HeroEntrance.tsx`: The component. It plays on mount and cleans up on unmount.
- `src/HeroEntrance.css`: The component's styles, one class per element. It also holds each element's first keyframe.
- `src/main.tsx`: Renders the component into the page.
- `src/index.css`: Centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.ts`: Vite, with React.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
