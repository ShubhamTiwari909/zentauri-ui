---
title: Exporting
description: The 96 export targets, what each one contains, and how to run it or add it to your own project.
---

**Export** in the top bar opens the export panel. Four choices make up a target:

| Choice    | Options                                                          |
| --------- | ---------------------------------------------------------------- |
| Framework | Vanilla (HTML and an ES module), React, Vue, Svelte or Astro     |
| Styling   | CSS, Tailwind CSS v4, or CSS Modules (React and Vue)             |
| Engine    | GSAP, Motion, the browser's Web Animations API, or CSS keyframes |
| Language  | JavaScript or TypeScript                                         |

That makes 96 targets. CSS Modules can't be picked with Vanilla, Svelte or Astro; the panel says why. Your choices are remembered on this device.

![The export panel over the editor, set to React, CSS, GSAP and TypeScript. A line under the choices says GSAP plays everything as previewed and gives the npm install command. The file list shows PricingCard.tsx tagged Main, open in the code view, and the footer has a Download ZIP button for 9 files.](../../../assets/export-panel.png)

The panel lists the export's files. The file that holds the animation opens first and is tagged **Main**. Each file can be copied or downloaded on its own, and **Download ZIP** downloads the whole project. Under the choices, a line says whether the engine plays the project exactly as previewed, and gives the `npm install` command for adding the animation to a project you already have.

## Image files

Choose **Separate assets** under **Images** to include supported embedded images as files in the ZIP. Build-based exports put them under `public/assets/`. Build-free HTML exports use paths relative to the page. The default **Embed in code** keeps the original image source in the generated markup.

External URLs, unsupported image files, and SVGs that may load external content or execute code keep their original sources. Motion Studio lists those layers in the export panel.

For a worked example, [run your first React export](/guides/react-export/) with Tailwind, Motion, and a separate image asset.

## What you get

Every export is a complete project that runs as it is, with a README that says how to run it and how to use it in your own project. For a project with interactions, the README also lists each timeline and what starts it.

| Framework | Files                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Vanilla   | `index.html`, the animation module and a stylesheet. With TypeScript or Tailwind, they sit in `src/` and Vite builds them.                             |
| React     | A component, such as `src/HeroEntrance.jsx`, with its stylesheet (or CSS module), plus a small Vite app around it.                                     |
| Vue       | A single-file component, such as `src/HeroEntrance.vue`, with scoped styles or a CSS module; its script in `src/scripts/`; a small Vite app around it. |
| Svelte    | A Svelte 5 component, such as `src/HeroEntrance.svelte`, with its scoped styles; its script in `src/scripts/`; a small Vite app around it.             |
| Astro     | A component in `src/components/`, its script in `src/scripts/`, and a page in `src/pages/index.astro` that shows it.                                   |

Hidden layers are left out, with everything inside them and their tracks. So is a timeline that a hidden layer starts, such as a hover on it; the export panel lists what it leaves out. A staggered group keeps each visible layer's delay, as in the editor.

Vue and Svelte components call the script's `play(stage)` once they're on the page, and the function it returns when they go: `onMounted` and `onBeforeUnmount` in Vue, an `$effect` in Svelte. The script does nothing when it's imported, so the components also render on a server, in Nuxt or SvelteKit. With CSS Modules, each class is bound from the module (`className={styles[…]}` in React, `:class="$style[…]"` in Vue), and the animation still finds layers by `data-ms-id`. Vue and Svelte TypeScript exports use TypeScript 6, which `vue-tsc` and `svelte-check` need.

With **Web Animations**, the browser's own animation engine plays the export through `element.animate()`: there is nothing to install, and the plain Vanilla page has no import map. Springs become CSS `linear()` curves sampled from the editor's spring. Morphing a path animates the CSS `d` property, which Chromium and Firefox animate; in Safari a morphing path keeps its first outline.

With **CSS keyframes**, the animation is a stylesheet: one `@keyframes` rule per animated property, with the same curves, colours and caveats as Web Animations. A project that only plays on load exports no script at all; the plain Vanilla page is HTML and two stylesheets, and opens straight from your disk. Hover, click, scroll and in-view timelines wait in the stylesheet, paused, and a short script plays them. The stylesheet selects layers by their `data-ms-id` attributes, so it works whichever styling you pick, and its rule names start with the project's name.

Each layer is an element with a `data-ms-id` attribute, which the animation targets, and a class for its styles. Class names start with the project's name, such as `ms-hero-entrance__headline`, so two exports on one page keep their own styles. Text keeps its spaces and line breaks exactly as you typed them.

The engines are pinned to the versions the editor previews and is tested with: GSAP 3.15.1 (with `@gsap/react` 2.1.2 in React) and Motion 15.0.1.

## Run an export

Unzip it, then:

```bash
npm install
npm run dev
```

- **Vanilla with CSS and JavaScript** has nothing to build. `npm run dev` serves the folder, or serve it with any static server and open `index.html`; ES modules don't load from `file://`. The engine loads from jsDelivr through the import map in `index.html`.
- **Every other target** uses Vite or Astro. `npm run build` writes a static site to `dist/`, type-checking first in TypeScript, and `npm run preview` serves it.

## Use it in your own project

The README in each export lists the files to copy and the packages to install. In short:

- **Vanilla:** copy the `<section>` that holds the animation from `index.html` into your page, then load the stylesheet and the animation module as `index.html` does. The `<style>` block in `index.html` only centres the animation on its own page, and your page doesn't need it. The module exports `timeline` and `destroy()`.
- **React:** install the engine, copy the component and render it. It plays when it mounts and cleans up when it unmounts; with GSAP, `useGSAP` reverts every style it set.
- **Astro:** install the engine, copy the component and its script, and place the component on a page.
- **Tailwind:** your project needs Tailwind CSS v4. The classes are standard utilities and arbitrary values.

The animation's layers set their own text and box styles, so your site's rules for `body`, `p` or `section` don't change how it looks. The repository's `examples/` folder has three ordinary sites that use exports this way: a static page, a React app and an Astro article.

## Cleanup and reduced motion

- `destroy()` in Vanilla and Astro stops the animation and removes every listener and scroll trigger it added. With GSAP it also removes every style it set; with Motion it returns the elements to their starting state. A React component does the same when it unmounts.
- Visitors who ask for reduced motion see the finished state without animation. Interactions jump to their end or start, and scroll timelines show their end at once.

## How exports are checked

On every pull request, the project's CI builds and runs every target of every sample in a real browser:

- each export must finish at the same state as the editor's reference player;
- every element must render with the same styles as the plain CSS export;
- interactions, scroll, in-view and pinned timelines are checked part-way and at their ends, and under reduced motion.

The design of the exports is recorded in [ADR 0003](../../decisions/0003-gsap-adapter-and-vanilla-export/), [ADR 0004](../../decisions/0004-motion-adapter-and-react-export/) and [ADR 0007](../../decisions/0007-wider-exports/).

## Use an existing app

**Standalone** remains the default. **Component** includes the files to copy for Vanilla or React, the required assets and a `motion-manifest.json`. Follow its entry, installation and cleanup instructions. The Vanilla fragment supplies the markup. Keep the listed style and asset paths. For a Tailwind component, include the copied files in your app's source scan.

**Binding · experimental** animates existing wrappers on load. Select plain CSS and Web Animations, then Vanilla with JavaScript or React with TypeScript. Use independent X, Y and opacity tracks with 2–100 keys per track, ending within 60 seconds. Up to 32 animated layers can be bound. Select Standalone to export effects outside that scope.

Each slot name is the animated layer ID. Bind visible, connected HTML elements with positive dimensions and no competing transforms or opacity. If the host already uses these properties, supply your own dedicated wrapper. Keep your original button, label and handlers inside it.

```js
import { attachMotion } from "./attach-motion.js";

const handle = attachMotion({ card: wrapperElement });
// When navigating away
handle.destroy();
```

React clients can call `useMotion({ card: buttonRef })` with a stable ref. The hook cancels only its own animations on unmount. The hook rebinds when a render replaces the host node. Reduced motion goes directly to the last keys.

### Review responsive motion

Open **Responsive review** to examine reference samples at 375, 768 and 1440 px. Toggle reduced motion or activate a finding with Enter to jump to its width and sample. Load the JSON result from `inspect_export` to see recorded findings for the same artifact. This fixture uses fixed-size button rows with 24 px padding. Clipping may be intentional. Check your own layout, pacing and brand treatment in the host app.
