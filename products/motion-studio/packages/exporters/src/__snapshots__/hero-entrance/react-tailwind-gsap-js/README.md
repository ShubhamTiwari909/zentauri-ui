# Hero entrance

Exported from Motion Studio: a React component, styled with Tailwind CSS v4 utility classes, animated with GSAP 3.15.1, written in JavaScript. It plays when the component mounts; `useGSAP` reverts every style it set on unmount.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install gsap@3.15.1 @gsap/react@2.1.2`
2. Copy `src/HeroEntrance.jsx`.
3. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

```jsx
import HeroEntrance from "./HeroEntrance";

export default function Page() {
  return <HeroEntrance />;
}
```

## Files

- `src/HeroEntrance.jsx`: The component, styled with Tailwind utility classes. It plays on mount and cleans up on unmount.
- `src/main.jsx`: Renders the component into the page.
- `src/index.css`: Loads Tailwind and centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.js`: Vite, with React and Tailwind.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
