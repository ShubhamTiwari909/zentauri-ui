# Examples

Each example is an ordinary site that uses an animation exported from Motion Studio, following the export's own README ("Use it in your own project"). Between them they cover all three frameworks and both engines:

| Example                       | Export it uses                                 | Shows                                                                                         |
| ----------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| [`static-site`](static-site/) | Hero entrance · Vanilla, CSS, GSAP, JavaScript | The stage element and import map pasted into a static landing page, with no build step        |
| [`react-app`](react-app/)     | Pricing card · React, Tailwind v4, Motion, TS  | The component on an app's pricing page, unmounted and mounted again as the page switches view |
| [`astro-site`](astro-site/)   | Scroll story · Astro, CSS, GSAP, TypeScript    | Scroll, in-view and load timelines in the middle of a long article                            |

Each site has its own stylesheet, written the way sites usually are, with element selectors for `p`, `section` and `body`. The end-to-end tests check that every layer of the animation renders exactly as it does on the export's own page, and that it plays to the reference engine's values.

## Run one

```bash
pnpm install
pnpm --filter @motion-studio/example-react-app dev
```

The static site needs no build: `pnpm --filter @motion-studio/example-static-site dev` serves it.

## Keeping them current

The exported files live in each example's `exported/` folder, and the static site's page has the exported markup between `<!-- motion-studio:… -->` markers. They are copies of the exporters' committed snapshots. After an exporter change:

```bash
node examples/sync.mjs
```

`pnpm test` fails while any example differs from its export.

## Bind an existing button

Open [the button project](static-site/button.motionstudio.json) in the editor. Select **Export → Web Animations → Binding · experimental** with Vanilla, CSS and JavaScript. Unzip into an empty directory. Copy [binding.html](static-site/binding.html) into that directory beside `attach-motion.js`. Serve the directory locally, open the demo and attach both buttons. Stop the first while the second continues. Both should retain their keyboard focus and click actions.

[The recorded Chromium report](static-site/binding-report.json) shows a controlled button measurement at three widths. Load this file in Responsive review with the matching export. Run a fresh inspection whenever your artifact or browser changes.

For React, choose React, CSS, Web Animations and TypeScript. Copy the three binding files beside [Button.tsx](react-app/binding/Button.tsx) and [Reservations.tsx](react-app/binding/Reservations.tsx) in a client app. Render `<Reservations />` to try mounting and unmounting the host. In a Next.js App Router page, import Reservations from a Server Component. The client boundary owns the callback and DOM ref. Each wrapper ref must remain stable for the lifetime of its mount.
