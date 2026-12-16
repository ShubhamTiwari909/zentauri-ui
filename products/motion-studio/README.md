# Motion Studio

> Working name. See `packages/core/src/brand.ts`.

An open-source animation IDE that runs in the browser. Design motion once, preview it, and export clean code for your stack. No account and no backend.

![Playing the Hero entrance sample, switching the preview to Motion, opening the Product card sample and exporting it as a React component](docs/demo.gif)

**Status:** v0.3 (Phase 7): springs, stagger, hover, click, scroll, in-view and pinned triggers, SVG path drawing and morphing, a preset library, and a Try mode that runs the canvas as a live page, on top of v0.2's canvas editing and wider exports. Phase 8 (v1.0) is built: the editor works offline and installs as an app, there is a docs site, CI runs every check on each pull request, example sites show exports in use, and `core`, `engines` and `exporters` are ready to publish to npm with a release workflow. They stay private until the name and trademark check is done (ADR 0018).

## Visual effects

Select a layer and open **Animation → Visual effects** in the inspector. Preview a reveal, move its center or scrub the playhead. Apply once and edit the resulting keys. See the [channel matrix and measured examples](docs/effects/README.md).

## Browse recipes

Select one or more layers and open **Browse recipes** in the right inspector. The [coverage table](docs/recipe-coverage.md) lists 50 versioned recipes in ten families. Search by intent or open **Filters** to narrow by family, trigger, output and duration. **Match selected layers** checks kinds and counts. Review checks actual ownership, locked ancestors and existing motion.

1. Select three rectangles and compare Card reveal with Blur rise. Each lasts 600 ms per card. The playhead ends at 760 ms with 80 ms spacing. Set spacing to 120 ms to reach 840 ms.
2. Open **Bind** to change playback order by clearing and checking layers in sequence. Scrub or compare against the original before choosing **Apply recipe**. Undo once to restore the previous timeline. An incompatible selection shows an example and keeps Apply disabled.
3. To reuse a personal motion, capture a single layer with independent X, Y or opacity tracks. Export it and use **Import recipe or pack** to review JSON before saving. Replacement needs confirmation. Cloud browser entries last until reload.

[Search from MCP](packages/mcp/README.md#discover-and-apply-recipes) or read the [versioned definitions and tokens](docs/recipes.json). Each selection expands to editable v8 tracks. Removing a catalog entry leaves previously applied motion intact. Masks, magnetic interactions, 3D depth and particles are deferred.

## Quick start

From the Zentauri workspace root, use Node 24 and pnpm 9.

```bash
pnpm install
pnpm dev:studio
```

Open http://localhost:5173. The editor opens the **Hero entrance** sample; the **Samples** menu has six more.

1. Add text, shapes or images from the Layers panel. Drag them on the canvas, resize from the handles, rotate from the round handle (Shift snaps to 15°). Moves snap to the artboard and other layers; hold Alt to place freely.
2. Style them in the inspector: font, line height, letter spacing, alignment, multi-line text, borders, per-corner radius, gradients and up to four shadows. Shift-click several layers to align, space out or group them (⌘G).
3. In the inspector, pick a property under **Animate**: you get two keys, the second selected. Change its value.
4. Drag keys on the timeline (box-select several, Shift-click to add), copy and paste them with ⌘C and ⌘V, and shape each segment's ease in the graph editor. Drags snap to the playhead, markers, keys and footage lines.
5. Press M to drop a marker at the playhead; markers export as named labels.
6. Give any segment a **Spring** ease (stiffness, damping, mass) and fit the segment to its settle time. On a group, a track can **stagger** across the group's layers.
7. Under **Timelines**, add a **Hover**, **Click**, **Scroll** or **In view** timeline on the selected layer. Hover reverses on leave, a click toggles or restarts, scroll follows the page between two lines you set, and in view plays while the layer is visible (or once). A **Pinned scroll** timeline holds the whole animation at the top of the window and plays it across the scroll.
8. Import an **SVG** from the Layers panel: its shapes become paths you can **Draw** on, or **Morph** to another SVG's shape. Or start from a **preset**: fades, slides, pops, draw on, stagger in, pulses, exits, and hover, click and in-view interactions.
9. Play, scrub and loop. Switch the preview between **Reference**, **GSAP** and **Motion**: they match. Switch the canvas to **Try** to hover, click and scroll it as a visitor would.
10. **Export** to Vanilla, React, Vue, Svelte or Astro, styled with CSS, Tailwind v4 or CSS Modules, animated with GSAP, Motion, the browser's own Web Animations API or CSS keyframes, in JavaScript or TypeScript. Browse the files, then download the project as a ZIP: `npm install` and `npm run dev` run it.

Every project you edit is kept on this device: **Projects** lists them to open, duplicate or delete. **Save** downloads a `.motionstudio.json` file; **Open** loads one.

AI clients can make and edit animations too: `packages/mcp` is an MCP server that Claude Code, Claude Desktop and Codex can use to create projects, validate them, save `.motionstudio.json` files the editor opens, and export code. See the docs' [AI assistants guide](apps/docs/src/content/docs/guides/mcp.md).

A production build (`pnpm exec turbo run build --filter=@motion-studio/editor`, then `pnpm --filter @motion-studio/editor preview`) also works offline once it has loaded, and your browser can install it as an app. When a new version is deployed, the top bar offers to reload into it, keeping your work.

## What the MVP does

| Area     | v0.3                                                                                                                                                                                                |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Elements | Text, rectangle, ellipse, image (embedded in the project file), groups, SVG paths                                                                                                                   |
| Canvas   | Drag, resize, rotate, marquee, snapping guides, align and distribute, stacking order, lock and hide                                                                                                 |
| Style    | Fonts, text styling and case, borders per side, outlines, radius, gradients, shadows, image fit, filters, blur, blend modes                                                                         |
| Animate  | Opacity, X, Y, scale, rotate, fill colour, path draw and morph, blur and filters, text split by letter, word or line, following a moving path, parallax up and down or sideways; any ease or spring |
| Timeline | Box select, multi-key drag, snapping, copy and paste, markers, stagger across a group's layers                                                                                                      |
| Triggers | On load, hover, click, scroll (scrubbed between two lines), in view, and pinned scroll                                                                                                              |
| Presets  | Fades, slides, pops, draw on, stagger in, pulse, shake, exits, and hover, click and view effects                                                                                                    |
| Playback | Play, scrub, loop, 0.25×–2×; reference, GSAP, Motion or Web Animations preview; Try mode as a live page                                                                                             |
| Export   | Vanilla, React, Vue, Svelte or Astro × CSS, Tailwind v4 or CSS Modules × GSAP 3.15.1, Motion 15.0.1, Web Animations or CSS keyframes × JS or TS, as a ZIP                                           |
| Files    | A project library on this device, `.motionstudio.json` save and open, undo and redo                                                                                                                 |
| Offline  | Installable app that opens with no network once loaded, with an update prompt                                                                                                                       |
| AI       | An MCP server: AI clients create, edit, validate, save and export projects, with the schema, guidance and samples                                                                                   |
| Samples  | Hero entrance, Product card, Loading dots, Event ticket, Pricing card, Scroll story, Shape shift; a feature tour of six labelled samples                                                            |

Relevant pull requests run engine parity and a pairwise selection of exports in Chromium. Weekly, published-release and manual runs select all 96 targets per sample and test the packed packages. The workflow builds targets that need a build and checks TypeScript where applicable. Each must finish at the same state as the editor's reference engine, and render every element with the same styles as the plain CSS export.

## Commands

Run these from the Zentauri workspace root.

| Command                                                                               | What it does                                              |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `pnpm dev:studio`                                                                     | Starts the editor on port 5173                            |
| `pnpm --filter @motion-studio/docs dev`                                               | Starts the docs on port 4321                              |
| `pnpm exec turbo run build --filter='@motion-studio/*'`                               | Builds the Studio workspace                               |
| `pnpm exec turbo run lint check-types test --filter='@motion-studio/*'`               | Runs lint, types and unit tests                           |
| `pnpm exec turbo run test:browser test:packages test:e2e --filter='@motion-studio/*'` | Runs Chromium parity, packed-package and Playwright tests |
| `pnpm --filter motion-studio format:studio:check`                                     | Checks formatting with the Studio configuration           |

See the [deployment guide](../../docs/plans/motion-studio-migration.md) for hosting the editor and docs on their own domains.

## Layout

```text
apps/editor/          React + Vite + Tailwind editor
apps/docs/            Docs site: Astro + Starlight guides, reference and decision records
packages/core/        npm: the schema, validation, migrations, easing, sampler, reference player
packages/engines/     npm: GSAP and Motion players, capability flags, parity tests
packages/exporters/   npm: Vanilla, React, Vue, Svelte, Astro × CSS, Tailwind, CSS Modules × GSAP, Motion × JS, TS
packages/fixtures/    Sample projects shared by tests and the editor
packages/mcp/         MCP server: AI clients create, validate and export projects over stdio
docs/adr/             Decision records
tests/e2e/            Playwright tests
tests/packages/       The npm packages tested as users install them, and their API reports
examples/             Sites that use exported animations: a static page, React, Vue and Svelte apps, an Astro article
```

## Decisions

- [ADR 0001: Schema v0 and its rules](docs/adr/0001-schema-v0.md)
- [ADR 0002: The reference engine](docs/adr/0002-reference-engine.md)
- [ADR 0003: GSAP adapter and Vanilla export](docs/adr/0003-gsap-adapter-and-vanilla-export.md)
- [ADR 0004: Motion adapter, React export and the v0.1 export matrix](docs/adr/0004-motion-adapter-and-react-export.md)
- [ADR 0005: Timeline depth, markers and schema v2](docs/adr/0005-timeline-depth-and-markers.md)
- [ADR 0006: Canvas editing, groups, the style batch and the project library](docs/adr/0006-canvas-groups-style-and-library.md)
- [ADR 0007: Wider exports: TypeScript, Astro, Tailwind v4 and ZIP](docs/adr/0007-wider-exports.md)
- [ADR 0008: Springs, stagger, and hover and click triggers](docs/adr/0008-springs-stagger-and-triggers.md)
- [ADR 0009: SVG paths, scroll and in-view triggers, and the preset library](docs/adr/0009-paths-scroll-and-presets.md)
- [ADR 0010: Try mode, pinned scroll and path morphing](docs/adr/0010-try-mode-pinning-and-morphing.md)
- [ADR 0011: The offline app](docs/adr/0011-offline-app.md)
- [ADR 0012: The docs site](docs/adr/0012-docs-site.md)
- [ADR 0013: Continuous integration](docs/adr/0013-continuous-integration.md)
- [ADR 0014: Exports inside other pages, and the examples](docs/adr/0014-exports-in-other-pages.md)
- [ADR 0015: More styling options and schema v6](docs/adr/0015-styling-options.md)
- [ADR 0016: Animated filters](docs/adr/0016-animated-filters.md)
- [ADR 0017: Parallax, split text and following a path](docs/adr/0017-advanced-motion.md)
- [ADR 0018: npm packages and releases](docs/adr/0018-npm-packages-and-releases.md)
- [ADR 0019: Locked and hidden layers, sideways parallax, lines and moving paths](docs/adr/0019-layer-visibility-and-motion-gaps.md)
- [ADR 0020: Export target adapters, browser parity and a matrix that scales](docs/adr/0020-target-adapters-and-test-scaling.md)
- [ADR 0021: Vue and Svelte exports, and CSS Modules](docs/adr/0021-vue-svelte-and-css-modules.md)
- [ADR 0022: The Web Animations API as an engine](docs/adr/0022-web-animations-engine.md)
- [ADR 0023: CSS keyframes as an engine](docs/adr/0023-css-keyframes-engine.md)
- [ADR 0024: A feature tour of samples](docs/adr/0024-feature-tour.md)
- [ADR 0025: An MCP server for AI clients](docs/adr/0025-mcp-server.md)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, the project's rules and what a pull request needs. Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md). Report security problems privately, as [SECURITY.md](SECURITY.md) describes.

## License

MIT (proposed). GSAP is used under its own licence, which the project's legal review has cleared.
