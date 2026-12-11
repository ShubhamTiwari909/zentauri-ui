# Event ticket

Exported from Motion Studio: a React component, styled with plain CSS, animated with CSS keyframes, written in JavaScript. Its stylesheet plays it once on load, with no script.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`; `npm run preview` serves it.

## Use it in your own project

1. Copy `src/EventTicket.jsx`, `src/EventTicket.css` and `src/EventTicket.animation.css`.

```jsx
import EventTicket from "./EventTicket";

export default function Page() {
  return <EventTicket />;
}
```

## Files

- `src/EventTicket.jsx`: The component. It imports the stylesheet that plays it.
- `src/EventTicket.css`: The component's styles, one class per element.
- `src/EventTicket.animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `src/main.jsx`: Renders the component into the page.
- `src/index.css`: Centres the animation in the window.
- `index.html`: The page the app mounts into.
- `vite.config.js`: Vite, with React.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
