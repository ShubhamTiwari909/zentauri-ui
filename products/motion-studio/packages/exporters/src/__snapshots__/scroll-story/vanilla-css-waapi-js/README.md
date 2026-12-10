# Scroll story

Exported from Motion Studio: plain HTML and an ES module, styled with plain CSS, animated with the Web Animations API, written in JavaScript. `destroy()` stops every timeline and removes its listeners, and the elements go back to their own styles.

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

Or serve this folder with any static server and open `index.html`: ES modules don't load from `file://`. There is nothing to build or load: the browser's own animation engine plays it.

## Use it in your own project

1. Copy the `<section>` with `data-ms-stage` from `index.html` into your page.
2. Copy `styles.css` and `animation.js`, and load them from your page as `index.html` does.

## Files

- `animation.js`: The animation, an ES module. It exports `timeline` and `destroy()`.
- `index.html`: The page. Each element carries `data-ms-id`, which the animation targets. A `<style>` block centres the animation in the window.
- `styles.css`: The animation's layout and styles, one class per element.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
