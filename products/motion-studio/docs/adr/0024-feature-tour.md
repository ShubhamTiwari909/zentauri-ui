# ADR 0024: A feature tour of samples

- **Status:** Accepted (Phase 10)
- **Date:** 2026-12-10
- **Code:**
  - `packages/fixtures/src/tour/` (`shared.ts`, `properties.ts`, `easing.ts`, `stagger.ts`, `triggers.ts`, `paths.ts`, `styles.ts`), `packages/fixtures/src/index.ts` (`TOUR_PROJECTS`)
  - `apps/editor/src/state/persistence.ts` (`TOUR_SAMPLES`), `apps/editor/src/components/TopBar.tsx`
  - `packages/engines/src/gsap/plan.ts` (`GSAP_EASE_PRECISION`), `gsap/player.ts`, `packages/exporters/src/gsap-code.ts`, `packages/exporters/src/css.ts` (stage `overflow: clip`)
  - Tests: `packages/fixtures/src/index.test.ts`, the GSAP, Motion and browser parity tests, `packages/exporters/src/export.test.ts`, `tests/e2e/global-setup.ts`, `tests/e2e/specs/exported-site.spec.ts`, `tests/e2e/specs/editor-shell.spec.ts`, `tests/e2e/support/exports.ts`

## Context

The seven samples each show a finished piece of motion design, and between them use every animatable property, but a new user can't tell from them which setting does what, and several options appear in none of them: click "restart", in view "once", stagger from the last or the centre, stagger by word or line, following a path while turning, animated brightness and saturation, inset shadows, padding, `contain` and `fill` image fit, and hidden and locked layers.

## Decisions

| Topic          | Rule                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The tour       | Six short samples, one per part of the editor: Properties, Easing, Stagger, Triggers, Paths and shapes, Styles. Together they use every animatable property, ease kind, stagger origin and split, trigger and option (except pin, which a project can't combine with scroll or in view; Shape shift has it), and every style group.                                                                                              |
| Labels         | Every demonstration has a label and, in monospace below it, the setting that makes it as it reads in the project file (`stagger: { each: 90, from: "last" }`), so selecting a layer shows the same setting in the inspector and timeline.                                                                                                                                                                                        |
| Look           | One dark theme, a locked backdrop, a title and a one-line hint that fade in on load. Interactive cards are groups, so the whole card is the hover or click target.                                                                                                                                                                                                                                                               |
| Editor         | The Samples menu lists the samples and the tour in two option groups, "Samples" and "Feature tour", the tour names without their "Tour:" prefix.                                                                                                                                                                                                                                                                                 |
| Tests          | Lighter than the samples, as decided: schema checks; parity in GSAP, Motion and Web Animations against the reference, in Node and Chromium; every one of the 96 targets must export each tour sample with no issues and code Prettier can parse; and in end-to-end tests, the build-free Vanilla page for each engine runs the same end-state, reduced-motion, static-style and interaction checks as the samples. No snapshots. |
| GSAP easing    | The tour's 820 px ease-out showed GSAP's CustomEase, at its default 200-point lookup, drifting 0.67 px (0.08% of the move) from the exact curve, past the 0.5 px tolerance. CustomEase now samples at `precision: 2` (400 points) in the preview and in GSAP exports, which keeps every project within tolerance. Every GSAP snapshot with a bezier ease changes by that argument alone.                                         |
| Stage overflow | Triggers' scroll card is an HTML layer, which the samples' scroll targets never were. Motion exports play scroll on a native `ViewTimeline`, which follows the nearest scroll container, and the stage's `overflow: hidden` made the stage one: the timeline froze at the card's place in the stage. Every export's stage now uses `overflow: clip`, which clips the same way without being a scroll container.                  |
| Test fixes     | The end-state check compares angles modulo 360°: a full turn renders as 0°. The interaction test loads a fresh page for each interaction, since hovering one layer scrolls the page and can play another's in-view timeline.                                                                                                                                                                                                     |

## Consequences

- A new user can open a tour sample, select a layer and see how a setting makes the motion they watch.
- The tour adds 6 × 4 build-free pages to the end-to-end run rather than 6 × 96 built targets; a framework-specific bug that only a tour sample triggers would be missed until a sample covers it.
- Motion's Node parity test waits a real frame per sample, per timeline; Triggers has seven timelines, so those tests now allow 15 s.
