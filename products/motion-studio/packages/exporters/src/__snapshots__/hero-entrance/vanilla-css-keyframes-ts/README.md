# Hero entrance

Exported from Motion Studio: plain HTML, styled with plain CSS, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it once on load, with no script.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Copy the `<section>` with `data-ms-stage` from `index.html` into your page.
2. Copy `src/animation.css` and `src/styles.css`, and load them from your page as `index.html` does.

## Files

- `src/animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `index.html`: The page. Each element carries `data-ms-id`, which the animation targets. A `<style>` block centres the animation in the window.
- `src/styles.css`: The animation's layout and styles, one class per element.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
