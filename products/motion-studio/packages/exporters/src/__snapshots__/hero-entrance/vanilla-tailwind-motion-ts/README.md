# Hero entrance

Exported from Motion Studio: plain HTML and an ES module, styled with Tailwind CSS v4 utility classes, animated with Motion 15.0.1, written in TypeScript. It plays once on load. `destroy()` stops it and returns elements to their starting state.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`, after type-checking; `npm run preview` serves it.

## Use it in your own project

1. Install the engine: `npm install motion@15.0.1`
2. Copy the `<section>` with `data-ms-stage` from `index.html` into your page.
3. Copy `src/animation.ts`, and load it from your page as `index.html` does.
4. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

## Files

- `src/animation.ts`: The animation, an ES module. It exports `timeline` and `destroy()`.
- `index.html`: The page, styled with Tailwind utility classes. Each element carries `data-ms-id`, which the animation targets.
- `src/styles.css`: Loads Tailwind and centres the animation in the window. Your own page only needs Tailwind.
- `vite.config.ts`: Vite, with Tailwind.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation.
