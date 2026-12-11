# Scroll story

Exported from Motion Studio: plain HTML and an ES module, styled with Tailwind CSS v4 utility classes, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it; the script plays the triggered timelines, and `destroy()` removes their listeners.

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

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Copy the `<section>` with `data-ms-stage` from `index.html` into your page.
2. Copy `src/animation.ts` and `src/animation.css`, and load them from your page as `index.html` does.
3. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

## Files

- `src/animation.ts`: The script that plays the hover, click, scroll and in-view timelines, whose CSS animations wait paused. It exports `destroy()`.
- `src/animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `index.html`: The page, styled with Tailwind utility classes. Each element carries `data-ms-id`, which the animation targets.
- `src/styles.css`: Loads Tailwind and centres the animation in the window. Your own page only needs Tailwind.
- `vite.config.ts`: Vite, with Tailwind.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
