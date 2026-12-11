# ADR 0002: The reference engine

- **Status:** Accepted (Phase 1)
- **Date:** 2026-12-07
- **Code:** `packages/core/src/easing.ts`, `interpolate.ts`, `sample.ts`, `player.ts`

## Context

Every engine adapter (GSAP in Phase 2, Motion in Phase 3) will be checked against one reference: given a project and a time, what is each property's value? That reference has to be deterministic, headless and independent of any engine, so parity tests can compare engines against it and the editor can scrub without one.

## Decisions

| Topic                | Rule                                                                                                                                                                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ease presets         | The CSS definitions: `easeIn` = cubic-bezier(0.42, 0, 1, 1), `easeOut` = (0, 0, 0.58, 1), `easeInOut` = (0.42, 0, 0.58, 1). An engine's own preset of the same name is not the same curve: adapters must reproduce these, for example with GSAP's CustomEase. |
| Cubic-bezier solver  | Solve x(s) = progress by Newton's method (8 iterations, 1e-7), falling back to bisection; return y(s). Tested against the analytic curve to 1e-5. y may leave 0–1 (overshoot); x is clamped by the schema.                                                    |
| Sampling             | Before a track's first key it holds the first value; after the last it holds the last. Between keys, the earlier key's ease shapes the segment (ADR 0001).                                                                                                    |
| Number interpolation | `a·(1−p) + b·p`, exact at both ends.                                                                                                                                                                                                                          |
| Colour interpolation | Channel-wise in gamma-encoded sRGB, alpha included, rounded to whole channels. Output is lowercase `#rrggbb`, or `#rrggbbaa` when not opaque.                                                                                                                 |
| Duration             | A timeline lasts until its last key. v0 timelines all start on load together, so a project lasts as long as its longest timeline.                                                                                                                             |
| Player               | `createReferencePlayer` owns time only (play, pause, resume, restart, seek, speed, loop, subscribe, destroy). Callers sample the project at `player.time`. It never touches the DOM.                                                                          |
| Clock                | A `Ticker` is injected. The default uses `requestAnimationFrame`, with a 60 Hz timeout outside browsers. Tests use a manual ticker, so playback tests are deterministic.                                                                                      |
| End of a run         | Without loop, time clamps to the duration and playback stops; `play()` from the end starts again at 0. With loop, time wraps modulo the duration.                                                                                                             |
| Seeking              | Clamped to 0–duration. Re-anchors the clock so the next frame does not add time from before the seek. Keeps the playing state.                                                                                                                                |
| Display frames       | The editor shows 24 fps frames and snaps scrubbing to them. Frames are a view: the schema and the player work in milliseconds.                                                                                                                                |

## Consequences

- Parity tests in Phases 2 and 3 sample each engine and the reference at the same times and compare within a tolerance.
- The editor opens with the playhead on the last frame so the finished design shows; Play runs from 0.
- Undo history in the editor is stored as Immer patches (`apps/editor/src/state/document-store.ts`). Consecutive edits with the same coalesce key, such as one drag, undo as one step. History is capped at 200 steps.

## Open questions

- **Motion's colour mixing.** Motion mixes colours in an approximately linear-light space, not gamma-encoded sRGB. The Motion adapter (Phase 3) may need to bake colour tracks into dense keyframes to match the reference, or ADR 0001's colour rule changes. Measure before deciding.
- **GSAP preset mapping.** GSAP's `power1.inOut` is not cubic-bezier(0.42, 0, 0.58, 1). Confirm CustomEase is acceptable under the GSAP licence question already open in the MVP plan.
