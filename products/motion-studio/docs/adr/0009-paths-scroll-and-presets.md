# ADR 0009: SVG paths, scroll and in-view triggers, and the preset library

- **Status:** Accepted (Phase 7, second batch of v0.3)
- **Date:** 2026-12-08
- **Code:**
  - `packages/core/src/schema.ts`, `packages/core/src/sample.ts`, `packages/core/src/style.ts`
  - `packages/engines/src/*/plan.ts`
  - `packages/exporters/src/interactions.ts`, `packages/exporters/src/markup.ts`, `packages/exporters/src/css.ts`
  - `apps/editor/src/lib/svg-import.ts`, `apps/editor/src/lib/presets.ts`, `apps/editor/src/components/TimelineStrip.tsx`

## Context

The second half of v0.3 has three parts:

- SVG path drawing, which needs a new element type;
- scroll-driven animation, where GSAP and Motion differ most;
- a preset library.

As with the first batch, each feature needs capability flags and parity or e2e tests in all 24 export targets.

## Decisions

| Topic                    | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schema v5                | Four additions:<br>• A `path` element, with `d` in the coordinates of its `viewBox`. It is drawn stretched to its frame, with a stroke that keeps its width. New style fields: `stroke`, `strokeWidth`, `strokeLinecap`, `fill`.<br>• A `draw` property from 0 to 1, for paths only.<br>• A `scroll` trigger with `start` and `end` points.<br>• A `view` trigger with an `inset` and `once`.<br>`MIGRATIONS[4]` is the identity: v4 files are valid v5.                                                                                                                                           |
| Drawing without plugins  | A path carries `pathLength="1"`, `stroke-dasharray: 1` and `stroke-dashoffset: calc(1 - var(--ms-draw, 1))`. The `draw` property animates the CSS variable `--ms-draw` on the path's element. Both engines tween CSS variables, so there's no DrawSVG plugin, no `pathLength` special case, and no second target per element: transforms, opacity and drawing all act on the same element. The canvas does the same.                                                                                                                                                                               |
| Scroll points            | A point is `[target, viewport]`: the point `target` of the way down the trigger layer meets the line `viewport` of the way down the window. Progress is linear in scroll between start and end. Core's `scrollProgress` defines it, and the e2e suite measures exports against it. GSAP writes the point as `start: "0% 100%"`, Motion as `offset: ["0 1", …]`. A scroll timeline's time is its progress × its duration (`scrub: true`, or Motion's `scroll(animation)`).                                                                                                                          |
| In view                  | The timeline plays while any part of the target is inside the window, less `inset` at the top and bottom, and reverses when it leaves; `once` plays it the first time only. GSAP uses a ScrollTrigger from `"0% {100 − inset}%"` to `"100% {inset}%"` with enter, leave and back callbacks. Motion uses `inView` with a negative root margin. Both describe the same box, and core's `isInView` defines it.                                                                                                                                                                                        |
| Trigger layers that move | ScrollTrigger and Motion measure a trigger layer differently when its own transform animates: one measures the transformed box, the other the layout box. The rule is to trigger from a layer that stays put. The editor warns in Aurora Rose when a scroll or in-view target moves in its own timeline.                                                                                                                                                                                                                                                                                           |
| Scrolling pages          | A page with scroll or in-view timelines gets `padding: 100vh 0` on the body, so the animation can scroll in and out. Components stay self-contained, and only the page around them changes.                                                                                                                                                                                                                                                                                                                                                                                                        |
| Reduced motion           | A scroll timeline shows its end at once and isn't linked to scroll. In-view timelines jump to their end or start, like the other interactions.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Cleanup                  | GSAP's ScrollTriggers are created through `context.add()` (in a page) or inside `useGSAP`, so reverting the context removes them. Motion's `scroll()` and `inView()` return stops, which go in a `stops` list that `destroy()` or the effect cleanup calls.                                                                                                                                                                                                                                                                                                                                        |
| SVG import               | A file's drawable shapes become path layers: paths as they are, and lines, polylines, polygons, rects, circles and ellipses converted to path data. Each keeps its stroke, width, cap and fill, inherited up to the root `<svg>`. They come in as SVG draws them: no fill means black, no stroke means none. Several shapes form a group named after the file, every path sharing the viewBox and the group's frame. Shapes inside transforms are imported without the transform, and the editor says so. Definitions (`defs`, clip paths, masks) are skipped.                                     |
| Presets                  | Ready-made animations, applied to the selected layer as one undo step.<br>• **Values:** relative to the layer. An entrance ends where it sits, at its own opacity.<br>• **Placement:** entrances, emphasis and exits start at the playhead in the active timeline. Interactions (lift or grow on hover, press on click, reveal in view) make their own timeline.<br>• **Validation:** a preset is applied to a draft and validated with the schema, and refused with the schema's reason when invalid. The library can't drift from the rules (one timeline per property, stagger, draw on paths). |

## Consequences

- Old files keep opening. Files saved now need this editor or a later one.
- The sixth sample, Scroll story, covers this batch in all 24 targets:
  - a drawn underline, and staggered sprung icons;
  - a scroll-drawn chart over a rising panel;
  - an in-view badge.
- In Chromium, the e2e suite checks:
  - scroll progress part-way and past the end, against the reference;
  - the in-view timeline in and out;
  - reduced motion;
  - static styles against plain CSS.
- Parity tests run every timeline of a v5 fixture through both engines. The scroll and in-view timelines play by time there, since jsdom has no layout.
- `checkCompatibility` reports `scroll` as native in both engines.
- Path morphing, scroll pinning and trying interactions on the editor canvas came later in v0.3: see ADR 0010.
