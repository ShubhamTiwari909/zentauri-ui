# Shape shift

Exported from Motion Studio: plain HTML and an ES module, styled with plain CSS, animated with CSS keyframes, written in JavaScript. Its stylesheet plays it; the script plays the triggered timelines, and `destroy()` removes their listeners.

## What plays

- **Intro** plays once on load.
- **Story** pins the animation to the top of the window for 2 windows of scroll, and plays across them.

The page gives the animation a window's height of room above and below, so it can scroll in and out.

## Run it

```bash
npm install
npm run dev
```

Or serve this folder with any static server and open `index.html`: ES modules don't load from `file://`. There is nothing to build or load: the browser's own animation engine plays it.

## Use it in your own project

1. Copy the `<div>` with `data-ms-pin` from `index.html`, which holds the animation, into your page.
2. Copy `styles.css`, `animation.css` and `animation.js`, and load them from your page as `index.html` does.

## Files

- `animation.js`: The script that plays the hover, click, scroll and in-view timelines, whose CSS animations wait paused. It exports `destroy()`.
- `animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `index.html`: The page. Each element carries `data-ms-id`, which the animation targets. A `<style>` block centres the animation in the window.
- `styles.css`: The animation's layout and styles, one class per element.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
