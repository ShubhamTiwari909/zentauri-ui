# Shape shift

Exported from Motion Studio: plain HTML and an ES module, styled with Tailwind CSS v4 utility classes, animated with the Web Animations API, written in TypeScript. `destroy()` stops every timeline and removes its listeners, and the elements go back to their own styles.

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
2. Copy `src/animation.ts`, and load it from your page as `index.html` does.
3. Your project needs Tailwind CSS v4: the classes are standard utilities and arbitrary values.

## Files

- `src/animation.ts`: The animation, an ES module. It exports `timeline` and `destroy()`.
- `index.html`: The page, styled with Tailwind utility classes. Each element carries `data-ms-id`, which the animation targets.
- `src/styles.css`: Loads Tailwind and centres the animation in the window. Your own page only needs Tailwind.
- `vite.config.ts`: Vite, with Tailwind.
- `tsconfig.json`: TypeScript settings, strict.
- `package.json`: Scripts and exact package versions.

Visitors who ask for reduced motion see the finished state without animation: interactions jump to their end or start, and scroll timelines show their end at once.
