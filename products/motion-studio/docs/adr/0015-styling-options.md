# ADR 0015: More styling options and schema v6

- **Status:** Accepted (Phase 9)
- **Date:** 2026-12-09
- **Code:**
  - `packages/core/src/schema.ts`, `packages/core/src/style.ts` (`staticCss`, `filterCss`)
  - `packages/exporters/src/tailwind.ts`
  - `apps/editor/src/components/StyleFields.tsx`, `apps/editor/src/components/ElementFields.tsx`

## Context

Layers could be filled, bordered, rounded and shadowed, and text had a font, size, weight, line height, tracking and alignment. Designers asked for the next layer of control: text style and case, text placed down its box, images that fit or crop around a point, filters and blend modes, and borders that differ by side. Each new style has to look the same on the canvas and in all 24 export targets.

## Decisions

| Topic             | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Schema v6         | New optional style fields: `fontStyle`, `textDecoration`, `textTransform`, `verticalAlign`, `padding`, `objectFit`, `objectPosition`, `filter`, `backdropBlur`, `blendMode` and `outline`. `borderWidth` and `borderColor` also take a `[top, right, bottom, left]` tuple. `MIGRATIONS[5]` is the identity: v5 files are valid v6.                                                                                                                                                                                                         |
| One source of CSS | Every field becomes CSS in core's `staticCss`, which the canvas, the live engine previews and every exporter share. Tailwind exports map each declaration to the idiomatic utility where one exists (`italic`, `uppercase`, `justify-center`, `mix-blend-multiply`) and an arbitrary property otherwise, so the computed styles match the plain CSS export value for value.                                                                                                                                                                |
| Text placement    | Text set to sit in the middle or at the bottom of its box becomes a one-column flex container, so its lines stay together and alignment still applies across them. Top needs no declarations.                                                                                                                                                                                                                                                                                                                                              |
| Borders           | A border with one width and one colour stays one `border` shorthand, as before. Per-side widths or colours use the longhands `border-width`, `border-style` and `border-color`. An outline is `outline` plus `outline-offset` when it has one.                                                                                                                                                                                                                                                                                             |
| Effects           | Filters, backdrop blur and blend mode apply to every kind of layer, groups and paths included. Filters are written in a fixed order (blur, brightness, contrast, saturate, grayscale), leaving out any that are unset. The editor shows the adjustments as percentages, where 100% (0% for grayscale) leaves the layer unchanged and removes the field.                                                                                                                                                                                    |
| Images            | Exports style the `<img>` itself, so its fit and focal point are `object-fit` and `object-position`. Cover stays the default. On the canvas the picture inside the layer's box takes them.                                                                                                                                                                                                                                                                                                                                                 |
| Tests             | The Event ticket sample now uses uppercase and italic text, text placed in the middle, a per-side border with an outline, a blurred glow in screen blend mode, and a backdrop blur. The Product card's photo is now an image layer (an embedded SVG) that covers its box around a focal point, with a colour boost, beside a struck-through old price. The e2e static-style comparison checks the new properties in every target, the border's style and colour on each side that has a width, and the outline's style, colour and offset. |

## Consequences

- Files saved now need this editor or a later one. Older files keep opening.
- Exports of projects that don't use the new fields are unchanged.
- Blur and the colour adjustments are static styles here. Animating them comes next, as its own change.
- Not included: per-side border styles, letter-by-letter text styles, image cropping by drag on the canvas, and filters beyond the five listed.
