# @motion-studio/exporters

Turns a Motion Studio project into a project that runs as it is: Vanilla, React, Vue, Svelte or Astro × plain CSS, Tailwind v4 or CSS Modules (React and Vue) × GSAP, Motion, the Web Animations API or CSS keyframes × JavaScript or TypeScript (96 targets).

```sh
npm install @motion-studio/exporters
```

```js
import { loadProject } from "@motion-studio/core";
import { exportProject, formatBundle, zipBundle } from "@motion-studio/exporters";

const result = loadProject(projectFile);
if (!result.ok) throw result.error;
const bundle = await formatBundle(
  exportProject(result.project, {
    framework: "astro",
    styling: "css",
    engine: "gsap",
    language: "ts",
  }),
);
const zip = zipBundle(bundle); // or write bundle.files yourself
```

It runs in Node and in browsers. `core` and `engines` come with it.

| Framework | Layout                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------- |
| Vanilla   | CSS + JS: `index.html`, `styles.css`, `animation.js`, build-free. Otherwise a Vite project.     |
| React     | A Vite app: `src/<Name>.jsx` (or `.tsx`), its stylesheet for plain CSS, `src/main`, configs.    |
| Astro     | `src/components/<Name>.astro`, the animation module in `src/scripts/`, `src/pages/index.astro`. |

Every target also has `package.json` and `README.md`.

Load timelines play on load. Each hover, click, scroll or in-view timeline becomes its own paused timeline. Hover and click are wired to `pointerenter`/`pointerleave` or to click plus Enter and Space. Scroll and in view go through GSAP ScrollTrigger or Motion's `scroll()` and `inView()`, and a page with them gets room to scroll. Paths export as inline SVG, drawn through the `--ms-draw` CSS variable (ADR 0009). All its listeners share one `AbortController`, so `destroy()` or the component's cleanup removes them. Springs are written as a small `spring()` function, the same one the editor previews with. Stagger uses each engine's own API where it matches the editor's rule. See ADR 0008.

- `exportProject(project, options)` generates a bundle: its files, the main file, compatibility issues and the packages to install.
- `formatBundle` formats a bundle with Prettier, which loads on demand.
- `zipBundle` packs a bundle into one folder in a ZIP.
- `EXPORT_TARGETS` lists all 96 targets, and `targetId` names one, e.g. `react-tailwind-motion-ts`.

Snapshots for every sample live in `src/__snapshots__/<sample>/<target>/`. The Playwright suite type-checks, builds and runs each of them. See ADRs 0003, 0004 and 0007.

ESM only, with types included. The documentation's Packages guide covers all three packages.

## Check a target before exporting

Call `analyzeExport(project, options, { noScript: true })` to require a page that runs without browser JavaScript. The optional constraint covers both the host and the animation. For example, load-only Vanilla CSS keyframes pass, while scroll-triggered keyframes require a helper. Hidden layers and their dependent timelines are filtered first.

The version 1 report lists the target, required packages, triggers, sampled features, omitted IDs and diagnostics. It describes static requirements. Measure playback separately to verify fidelity.

- `allow` permits generation with the same options and constraints.
- `review` requires a decision about approximations. After reviewing, pass `acceptApproximation: true` alongside the constraints in the third argument to `exportProject`.
- `block` prevents generation even with acceptance. Change the target or project and analyze again.

### Delivery and inspection

Use `analyzeExport` for a target decision and `createDelivery` for component or binding files with a `motion-manifest.json` inventory. Verify final metadata with `artifactDigest`. For a binding, `referenceFrames` computes expected values for the test wrappers at `REVIEW_WIDTHS`. Only browser measurements provide evidence about the emitted runtime.
