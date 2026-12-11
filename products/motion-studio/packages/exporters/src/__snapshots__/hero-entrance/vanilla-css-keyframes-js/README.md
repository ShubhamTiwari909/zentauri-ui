# Hero entrance

Exported from Motion Studio: plain HTML, styled with plain CSS, animated with CSS keyframes, written in JavaScript. Its stylesheet plays it once on load, with no script.

## Run it

```bash
npm install
npm run dev
```

Or open `index.html` in a browser: there is no script, nothing to build and nothing to load. The browser plays the animation from its stylesheet.

## Use it in your own project

1. Copy the `<section>` with `data-ms-stage` from `index.html` into your page.
2. Copy `styles.css` and `animation.css`, and load them from your page as `index.html` does.

## Files

- `animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `index.html`: The page. Each element carries `data-ms-id`, which the animation targets. A `<style>` block centres the animation in the window.
- `styles.css`: The animation's layout and styles, one class per element.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
