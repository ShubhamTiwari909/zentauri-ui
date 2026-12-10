# Event ticket

Exported from Motion Studio: an Astro component, styled with plain CSS, animated with Motion 15.0.1, written in JavaScript. It plays once on load. `destroy()` stops it and returns elements to their starting state.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install motion@15.0.1`
2. Copy `src/components/EventTicket.astro` and `src/scripts/event-ticket.js`.

```astro
---
import EventTicket from "../components/EventTicket.astro";
---

<EventTicket />
```

## Files

- `src/scripts/event-ticket.js`: The animation, an ES module the component loads. It exports `timeline` and `destroy()`.
- `src/components/EventTicket.astro`: The component: the markup, its scoped styles and the script that plays it.
- `src/pages/index.astro`: The page, which renders the component.
- `astro.config.mjs`: Astro's settings (the defaults).
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
