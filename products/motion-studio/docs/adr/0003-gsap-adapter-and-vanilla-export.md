# ADR 0003: GSAP adapter and Vanilla export

- **Status:** Accepted (Phase 2). Class names superseded by ADR 0014.
- **Date:** 2026-12-07
- **Code:** `packages/engines/src/gsap/`, `packages/exporters/src/`

## Context

Phase 2 proves the whole pipeline once: build an animation in the editor, preview it in a real engine, export clean code, and show the export runs on its own. The legal team has cleared GSAP for use, including inside the editor (recorded in PRODUCT.md).

## Decisions

| Topic                   | Rule                                                                                                                                                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One plan, two consumers | `planGsapTimeline(project)` turns the schema into GSAP steps: starting values plus one `fromTo` per keyframe segment. The live player and the code exporter both build from it, so the preview and the export can't drift. |
| Property mapping        | `opacity`, `x`, `y`, `scale`, `backgroundColor` map by name; `rotate` → `rotation`. GSAP composes translate → rotate → scale, matching ADR 0001.                                                                           |
| Eases                   | Presets and custom curves become `CustomEase` cubic-beziers with the reference's exact control points. GSAP's own `power*` eases are never used. Linear is `"none"`.                                                       |
| Starting values         | Applied with `gsap.set` outside the timeline. A zero-length set at time 0 inside a timeline is undone when the playhead returns to exactly 0, which broke "hold the first value" in parity tests.                          |
| Tweens                  | `fromTo` with `immediateRender: false`, positioned at the segment's start in seconds.                                                                                                                                      |
| Cleanup                 | Everything runs inside `gsap.context`; `destroy()` calls `context.revert()`, which removes every inline style GSAP wrote. The editor relies on this to hand canvas nodes back to React when switching engines or editing.  |
| Parity                  | Each sample project and a coverage project with every property and ease are sampled at 61 times in jsdom; GSAP must match the reference within ±0.5 px, ±0.5°, ±0.01 opacity, ±0.005 scale and ±1.5 per colour channel.    |
| Editor preview          | In GSAP mode the canvas renders base styles only and GSAP animates the same DOM nodes. On every edit the GSAP player is destroyed before React renders, then rebuilt after.                                                |
| Vanilla file layout     | `index.html` (markup with `data-ms-id` on each element), `styles.css` (one class per element, `ms-<id>`; the stage is `ms__stage`, which no element id can produce), `animation.js` (the timeline), `README.md`.           |
| Loading GSAP            | An import map points `gsap` and `gsap/CustomEase` at jsDelivr, pinned to the tested version (3.15.1). The module imports the bare specifiers, so a bundler user deletes the import map and installs `gsap`.                |
| Generated code contract | `animation.js` exports `timeline` and `destroy()`. It honours `prefers-reduced-motion` by jumping to the finished state. It depends on nothing but GSAP.                                                                   |
| Markup                  | Text elements are `<p>`; images keep their `alt`; shapes are `aria-hidden` because they carry no content. Text is HTML-escaped.                                                                                            |
| Formatting              | Every file is formatted with Prettier's defaults. The editor loads Prettier only when the export panel opens. A test asserts formatting is stable (formatting twice changes nothing).                                      |
| Standalone proof        | A Playwright test serves the committed export snapshot with GSAP answered from the installed package (no network), checks no console errors, start, middle and end states, reduced motion, and `destroy()`.                |

## Consequences

- The exporter's snapshot under `packages/exporters/src/__snapshots__/hero-entrance/` is both the regression fixture and the site the standalone test runs. Update it with `pnpm --filter @motion-studio/exporters test -u` after an intended change, and review the diff.
- ZIP download waits for v0.2; "Download all" saves each file.
- React, Motion, TypeScript, Astro and Tailwind outputs are refused by `exportProject` until their phases land.
