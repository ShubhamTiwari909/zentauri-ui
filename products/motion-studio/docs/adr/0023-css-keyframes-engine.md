# ADR 0023: CSS keyframes as an engine

- **Status:** Accepted (Phase 10)
- **Date:** 2026-12-10
- **Code:**
  - `packages/exporters/src/keyframes-code.ts`, `animation.ts` (`keyframesModule`), `react.ts` (`reactKeyframesComponent`), `waapi-code.ts` (`groupHelperLines`)
  - `packages/exporters/src/targets/engines.ts` (`keyframes`, and `stylesheet()` and `script()` on every engine), `targets/vanilla.ts`, `react.ts`, `astro.ts`, `vue.ts`, `svelte.ts`, `readme.ts`
  - `packages/engines/src/index.ts` (`KEYFRAMES_ENGINE`), `apps/editor/src/components/ExportPanel.tsx`
  - `tests/e2e/specs/exported-site.spec.ts`, `tests/e2e/global-setup.ts`

## Context

Step 4 of the plan after 1.0 (`docs/plans/after-1.0.md`, 2b): exports whose animation is a stylesheet. Decision 3 of the plan allows a small script for interactions. The Web Animations engine (ADR 0022) already turns a project into per-track keyframe lists with offsets, CSS easings, colour steps and registered variables, which is what `@keyframes` needs.

## Decisions

| Topic          | Rule                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| One plan       | The stylesheet is the Web Animations plan written as CSS: each track is a `@keyframes` rule with the same offsets, values and easings (an easing sits in the keyframe whose segment it shapes, as `animation-timing-function`), so both engines share springs as `linear()`, colour steps and the `translate` composition.                                                           |
| Names          | Rules are named `ms-<project>-<timeline>-<n>`, so two exports on one page keep their own (ADR 0014), and a script finds a timeline's animations by that prefix.                                                                                                                                                                                                                      |
| Selectors      | Each element's rule selects `[data-ms-stage] [data-ms-id]` (plus ` path` for shapes), never a class: the same stylesheet works with plain CSS, Tailwind, CSS Modules and Vue's or Svelte's scoping. One `animation` list per element holds every timeline's tracks in order, `linear` with the easing in the keyframes, `both` fill; `animation-composition` adds X and Y.           |
| Variables      | `@property` rules register the variables the animation uses, as `<number>`, as `CSS.registerProperty` does for Web Animations.                                                                                                                                                                                                                                                       |
| Load           | Load timelines play by themselves. A project with only load timelines exports no script: the Vanilla page is HTML and two stylesheets, and opens from `file://`.                                                                                                                                                                                                                     |
| Triggered      | Hover, click, scroll, pinned and in-view timelines are in the stylesheet too, `paused`. A small script finds them with `getAnimations({ subtree: true })` and plays them with the same `group()` and interaction wiring as Web Animations exports: a CSS animation is an `Animation`.                                                                                                |
| Scroll         | Scroll and pinned timelines use the script's scroll handler rather than `animation-timeline: scroll()` / `view()`: it keeps ScrollTrigger's start and end lines, pinning and reduced motion exactly as the other engines, and works in every browser. This departs from the plan's note that CSS would play scroll.                                                                  |
| Reduced motion | A media query sets load animations' durations and delays to 0 s, so they show their end at once. Triggered timelines keep their timing; the script jumps them to their end or start, as it does for the other engines.                                                                                                                                                               |
| Files          | Engines gain `stylesheet(project)` (null for GSAP, Motion and Web Animations) and `script(project)`. Frameworks write the stylesheet beside the component, or as `animation.css` for Vanilla, import it, and leave out the module, the effect and the stage ref when there is no script. A TypeScript export with no script and no Vite config has no `tsconfig.json` or `tsc` step. |
| Editor         | "CSS keyframes" is a fourth export engine. There is no CSS keyframes preview: Web Animations plays the same plan.                                                                                                                                                                                                                                                                    |
| Capabilities   | Those of Web Animations, including the Safari caveat on morphing paths' `d`.                                                                                                                                                                                                                                                                                                         |
| Targets        | 96 targets: each framework's stylings × GSAP, Motion, Web Animations or CSS keyframes × JavaScript or TypeScript. The pairwise matrix is 20 of them.                                                                                                                                                                                                                                 |

## Consequences

- A load animation can ship as CSS alone, with no JavaScript, which suits strict content security policies and pages that keep scripts out.
- The stylesheet holds every keyframe, so a long or spring-heavy timeline makes a larger stylesheet than the Web Animations module, which writes each spring once.
- The matrix grows to 96 targets × 7 samples; question 7 in the plan (pairwise on pull requests) matters more again.

### Finite playback in v8

CSS delivery blocks repeated timelines. Per-layer iterations cannot reproduce the shared stagger, gaps and reversed group clock used by the reference player. Use Web Animations for supported finite repeats.
