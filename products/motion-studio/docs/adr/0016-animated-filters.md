# ADR 0016: Animated filters

- **Status:** Accepted (Phase 9)
- **Date:** 2026-12-09
- **Code:**
  - `packages/core/src/properties.ts` (`FILTER_VARS`), `packages/core/src/style.ts` (`filterCss`), `packages/core/src/sample.ts` (`animatedByElement`)
  - `packages/engines/src/*/plan.ts`, `packages/engines/src/parity-fixtures.ts` (`FILTERS_PROJECT`)
  - `packages/exporters/src/css.ts`, `packages/exporters/src/tailwind.ts`, `apps/editor/src/lib/static-style.ts`

## Context

ADR 0015 added static filters. Animating them is harder than animating opacity: a layer has one `filter`, but blur, brightness, saturation and grayscale are separate ideas that people key separately, and a filter string can't be interpolated function by function by both engines in the same way.

## Decisions

| Topic              | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Four properties    | `blur` (0 to 200 px), `brightness` and `saturate` (0 to 3, 1 unchanged) and `grayscale` (0 to 1, 0 unchanged), on any layer. Contrast stays static.                                                                                                                                                                                                                                                                                                                                     |
| One variable each  | Each animated filter plays through its own CSS variable: `--ms-blur`, `--ms-brightness`, `--ms-saturate` and `--ms-grayscale`, as the Draw property does with `--ms-draw` (ADR 0009). GSAP and Motion both tween CSS variables, so the four play on independent keys, eases and timelines without composing a string.                                                                                                                                                                   |
| The layer's filter | When a layer has a filter track, its static `filter` reads the variable, falling back to its static value or to no change: `blur(calc(var(--ms-blur, 0) * 1px)) grayscale(var(--ms-grayscale, 0))`. Its other filters stay literal. Layers without filter tracks keep the plain filter of ADR 0015. To know which layers animate a filter, `staticCss` takes the element's animated properties, from core's `animatedByElement`, which counts staggered tracks on the layers they move. |
| Starting values    | A new filter track starts from the layer's static value, so a layer set to 20% grey starts there. Motion exports put each element's first filter values in its starting CSS, as they do its opacity and transform.                                                                                                                                                                                                                                                                      |
| Presets            | Blur in (Enter: from a 16 px blur, as it fades in) and Flash (Emphasis: brightness to 160% and back).                                                                                                                                                                                                                                                                                                                                                                                   |
| Tests              | `FILTERS_PROJECT` plays all four filters through both engines against the reference, on bezier, preset and spring eases, a staggered group and a hover timeline over a static filter. Hero entrance's headline comes into focus from a blur, and Product card's photo comes up from grey, in all 24 export targets. The e2e suite reads the filter the browser computes, with its variables resolved.                                                                                   |

## Consequences

- Exports of layers that animate a filter carry the variable-based `filter` and the variables in their timelines; others are unchanged.
- Tailwind exports write the variable-based filter as an arbitrary property.
- Not included: animating contrast, drop shadows as filters, and backdrop blur over time.
