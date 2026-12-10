# Shape shift

Exported from Motion Studio: plain HTML and an ES module, styled with plain CSS, animated with Motion 15.0.1, written in JavaScript. `destroy()` stops every timeline, removes its listeners and returns elements to their starting state.

## What plays

- **Intro** plays once on load.
- **Story** pins the animation to the top of the window for 2 windows of scroll, and plays across them.

The page gives the animation a window's height of room above and below, so it can scroll in and out.

## Run it

```bash
npm install
npm run dev
```

Or serve this folder with any static server and open `index.html`: ES modules don't load from `file://`. There is nothing to build. The engine loads from jsDelivr through the import map in `index.html`.

## Use it in your own project

1. Copy the `<div>` with `data-ms-pin` from `index.html`, which holds the animation, into your page.
2. Copy `styles.css` and `animation.js`, and load them from your page as `index.html` does, after the import map that loads the engine.

## Files

- `animation.js`: The animation, an ES module. It exports `timeline` and `destroy()`.
- `index.html`: The page. Each element carries `data-ms-id`, which the animation targets. A `<style>` block centres the animation in the window, and the import map loads the engine from jsDelivr.
- `styles.css`: The animation's layout and styles, one class per element. It also holds each element's first keyframe, so nothing flashes before Motion's first frame.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
