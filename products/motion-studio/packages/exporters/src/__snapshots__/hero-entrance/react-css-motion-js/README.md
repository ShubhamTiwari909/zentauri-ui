# Hero entrance

Exported from Motion Studio: a React component, styled with plain CSS, animated with Motion 15.0.1, written in JavaScript. It plays when the component mounts and stops on unmount.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install motion@15.0.1`
2. Copy `src/HeroEntrance.jsx` and `src/HeroEntrance.css`.

```jsx
import HeroEntrance from "./HeroEntrance";

export default function Page() {
  return <HeroEntrance />;
}
```

## Files

- `src/HeroEntrance.jsx`: The component. It plays on mount and cleans up on unmount.
- `src/HeroEntrance.css`: The component's styles, one class per element. It also holds each element's first keyframe.
- `src/main.jsx`: Renders the component into the page.
- `src/index.css`: Centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.js`: Vite, with React.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
