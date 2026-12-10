# Hero entrance

Exported from Motion Studio: plain HTML and an ES module, styled with plain CSS, animated with GSAP 3.15.1, written in TypeScript. It plays once on load. `destroy()` stops it and removes every style it set.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install gsap@3.15.1`
2. Copy the `<section>` with `data-ms-stage` from `index.html` into your page.
3. Copy `src/animation.ts` and `src/styles.css`, and load them from your page as `index.html` does.

## Files

- `src/animation.ts`: The animation, an ES module. It exports `timeline` and `destroy()`.
- `index.html`: The page. Each element carries `data-ms-id`, which the animation targets. A `<style>` block centres the animation in the window.
- `src/styles.css`: The animation's layout and styles, one class per element.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
