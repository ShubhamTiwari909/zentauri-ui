---
title: SVG paths
description: Import SVG shapes, draw their strokes on, and morph one shape into another.
---

Path layers come from SVG files. They can **draw** their stroke on and **morph** from one shape to another, in the editor and in every export, without GSAP plugins.

## Import an SVG

Press **Add SVG** in the Layers panel and pick a file.

- Paths come in as they are. Lines, polylines, polygons, rectangles, circles and ellipses are converted to path data.
- Each shape keeps its stroke colour, width, cap and fill, including values inherited from the elements around it. As in SVG, a shape with no fill set is filled black, and one with no stroke has none.
- A file with one shape adds one path layer. A file with several adds a group named after the file, with one path per shape, all sharing the file's viewBox.
- Shapes inside a `transform` come in without it, and the top bar says so. Definitions, clip paths and masks are skipped.

A path is drawn stretched to its layer's frame, and its stroke keeps its width as the layer is resized.

## Stroke

A path layer's inspector has a **Stroke** section in place of Fill, Border and Shadows: colour, width, cap (Round, Flat or Square), a fill if you add one, and opacity.

## Drawing

Animate **Draw** to reveal the stroke along its length. Draw reads as a percentage: 0% shows none of the stroke and 100% all of it. A new Draw track runs from 0% to 100% over a second.

Draw works through a CSS variable on the layer, so both engines animate it like any other value and exports need no drawing plugin. The **Draw on** [preset](../presets/) sets up a draw for you.

## Morphing

A path can morph from one outline into another.

1. Select a path layer and move the playhead to where the new shape should be reached.
2. Under **Stroke**, choose **Morph to an SVG shape…** and pick an SVG file. Its first shape is used.

If the path has no **Shape** track yet, you get one in the timeline being edited, with two keys: the path's current outline at the playhead, and the new shape 800 ms later. If it has one, the new shape becomes a key at the playhead.

Any two outlines can morph, because the editor matches them first:

- every key's outline is resampled to 48 points spread evenly along its length, as straight segments;
- the new shape is fitted into the layer's viewBox, keeping its proportions, centred;
- a closed shape starts at the point nearest the first key's start, so the morph doesn't twist.

A Shape key's value reads "Shape · 48 pts" in the inspector; there is no number to type. Like other properties, a layer's shape plays in one timeline at most, and **Shape** tracks don't stagger.

:::note
Shapes with holes or several separate parts are resampled as one joined outline, so they may morph with a connecting line. Use single-outline shapes for clean morphs.
:::

In exports, both engines set the path's `d` attribute number by number, and a morphing path starts with its first key's outline. See [ADR 0010](../../decisions/0010-try-mode-pinning-and-morphing/) for the details.
