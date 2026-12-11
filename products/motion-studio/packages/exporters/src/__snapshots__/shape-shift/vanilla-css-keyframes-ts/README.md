# Shape shift

Exported from Motion Studio: plain HTML and an ES module, styled with plain CSS, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it; the script plays the triggered timelines, and `destroy()` removes their listeners.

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

1. Copy the `<div>` with `data-ms-pin` from `index.html`, which holds the animation, into your page.
2. Copy `src/animation.ts`, `src/animation.css` and `src/styles.css`, and load them from your page as `index.html` does.

## Files

- `src/animation.ts`: The script that plays the hover, click, scroll and in-view timelines, whose CSS animations wait paused. It exports `destroy()`.
- `src/animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `index.html`: The page. Each element carries `data-ms-id`, which the animation targets. A `<style>` block centres the animation in the window.
- `src/styles.css`: The animation's layout and styles, one class per element.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
