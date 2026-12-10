# Hero entrance

Exported from Motion Studio: plain HTML, styled with Tailwind CSS v4 utility classes, animated with CSS keyframes, written in TypeScript. Its stylesheet plays it once on load, with no script.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Copy the `<section>` with `data-ms-stage` from `index.html` into your page.
2. Copy `src/animation.css`, and load it from your page as `index.html` does.
3. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

## Files

- `src/animation.css`: The animation, as CSS keyframes: the browser plays it, with no script for load timelines.
- `index.html`: The page, styled with Tailwind utility classes. Each element carries `data-ms-id`, which the animation targets.
- `src/styles.css`: Loads Tailwind and centres the animation in the window. Your own page only needs Tailwind.
- `vite.config.ts`: Vite, with Tailwind.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
