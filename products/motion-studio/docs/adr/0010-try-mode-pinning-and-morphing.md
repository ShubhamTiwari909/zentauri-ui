# ADR 0010: Try mode, pinned scroll and path morphing

- **Status:** Accepted (Phase 7 extras, v0.3). The pinned section's class name superseded by ADR 0014.
- **Date:** 2026-12-08
- **Code:**
  - `packages/core/src/schema.ts`, `packages/core/src/sample.ts`, `packages/core/src/interpolate.ts`
  - `packages/engines/src/*/player.ts`, `packages/engines/src/parity-fixtures.ts`
  - `packages/exporters/src/interactions.ts`, `packages/exporters/src/markup.ts`, `packages/exporters/src/css.ts`, `packages/exporters/src/naming.ts`
  - `apps/editor/src/state/try-runtime.ts`, `apps/editor/src/components/TryCanvas.tsx`, `apps/editor/src/lib/morph.ts`

## Context

ADR 0009 left three things out of v0.3:

- trying interactions on the editor canvas, where until now an interaction could only be scrubbed by time;
- scroll pinning, where the animation holds still on screen while the page scrolls through it;
- path morphing, which needs every shape key of a path to share one template.

Each one still has to pass parity and the e2e suite in all 24 export targets.

## Decisions

| Topic               | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Try mode            | An **Edit / Try** switch on the canvas. Try runs the artboard as a page, with every timeline on its own clock, as an export runs it:<br>• load timelines play from the start (**Replay load** plays them again);<br>• hover plays forward on enter and back on leave, and click toggles or restarts;<br>• the well scrolls like a window, so scroll, in-view and pinned timelines measure against it.<br>Nothing is editable there, and Esc goes back. Try uses the reference engine and pauses playback. |
| Many clocks         | `sampleProject` takes an optional `times` map from timeline id to time. Without it, sampling works as before: the active timeline at the playhead, the rest at rest. Try mode's runtime advances its clocks on animation frames and publishes them to a small store that the canvas samples.                                                                                                                                                                                                              |
| Pin trigger         | A `pin` trigger with a `length` from 0.5 to 10 windows. The stage sticks to the top of the window inside a section `1 + length` windows tall, and the timeline plays across that scroll. Core's `pinProgress` defines it: the section's distance above the top of the window, over its height less one window. GSAP uses a ScrollTrigger on the section from `"top top"` to `"bottom bottom"` with `scrub: true`. Motion uses `scroll(animation, { offset: ["start start", "end end"] })`.                |
| Pin rules           | A pin has no target layer: it pins the whole stage. A project can pin once, and a pinned project can't also have scroll or in-view timelines, because a sticky stage moves the boxes those engines measure. The schema refuses both, and the **Add…** menu disables the option that would break the rule and says why.                                                                                                                                                                                    |
| Pinned exports      | The stage is wrapped in `<div class="ms__pin" data-ms-pin>` with `height: calc(100vh * (1 + length))`, and the stage gets `position: sticky; top: 0`. The page keeps its 100vh padding above and below. Reduced motion shows the pinned timeline's end at once.                                                                                                                                                                                                                                           |
| Shape property      | A `shape` property for paths, with a path-data string per key. Every key of a track must have the same commands and number count. The schema checks that and refuses stagger on shape. `mixPath` interpolates number by number, rounded to three decimals, and holds the first key when the templates differ.                                                                                                                                                                                             |
| Morphing in engines | Both engines set the path's `d` attribute on the inner `<path>`: GSAP with `attr: { d }`, Motion by animating `d` on that element. No MorphSVG plugin is needed, since the keys already match. A morphing path is exported with its first key as its `d`.                                                                                                                                                                                                                                                 |
| Matching shapes     | The editor makes keys that match. **Morph to an SVG shape…** reads the file's first shape and resamples it and every existing key to 48 points along its length, as straight segments. The new shape is fitted into the layer's viewBox and, when closed, rotated to start nearest the first key's start so the morph doesn't twist. It is keyed at the playhead in the timeline being edited.                                                                                                            |
| Parity tolerance    | GSAP's CustomEase samples its curve, so shape numbers can drift by up to 0.051 viewBox units from the reference. The shape tolerance is 0.1 units, well under a pixel at any size the editor draws.                                                                                                                                                                                                                                                                                                       |
| Text whitespace     | Fixed in passing: Prettier collapsed runs of spaces and line breaks in exported text, which `white-space: pre-wrap` shows. HTML text now encodes line breaks, tabs and repeated, leading or trailing spaces as entities, JSX puts such text in an expression, and the HTML formatter uses strict whitespace sensitivity. The e2e suite now compares every text layer's rendered text with the editor's.                                                                                                   |

## Consequences

- Schema v5 gains the `pin` trigger and the `shape` property. Files that use neither are unchanged.
- The seventh sample, **Shape shift**, covers this in all 24 targets:
  - a load morph from a circle to a star on a spring;
  - a pinned story timeline that turns the blob, flips a wave, swaps the caption and fills a progress bar.
- In Chromium, the e2e suite checks that the pinned stage stays within a pixel of the window's top part-way through, and that its timeline matches the reference there. It also checks morph values against the reference within 0.1 units.
- Editor e2e tests cover Try mode's load, hover, click, scroll and pin, the pin rules in the **Add…** menu, and a morph from an imported SVG.
- Morphing needs the browser to measure paths, so it lives in the editor. Exports only carry the strings.
- Still out of scope: shapes with holes or several subpaths, which resample as one joined outline, and pinning only part of a page.
