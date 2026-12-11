---
title: Advanced motion
description: Parallax, split text, following a path, and animated filters.
---

These build on ordinary tracks, so they play the same in the editor, in Try mode and in every export, and both engines are tested against the reference player on each of them.

## Parallax

Give a layer a **Depth** in the inspector's **Parallax** section, from −100% to 100%, and choose how it **Drifts**. Layers with depth drift at different speeds as the page scrolls:

- **Up and down:** above 0, a layer sits further back and drifts down as the page scrolls; below 0, it comes forward and moves up faster.
- **Sideways:** above 0, a layer drifts right as the page scrolls; below 0, it drifts left.
- At the middle of the scroll, every layer is where you placed it.

Depth writes a scroll timeline called **Parallax**, with one straight Y or X track per layer. Its scroll runs from the artboard's top reaching the bottom of the window to its bottom leaving the top, measured against the bottom-most layer, which stays put and takes no depth. A layer at full depth travels a quarter of the artboard's height (or width, sideways) each way.

A layer can only drift along an axis that doesn't already play in another timeline: a property plays in one timeline at most. So a headline that rises on load can still drift sideways, and the section starts on **Sideways** for it. A pinned project can't use parallax, because it can't have scroll timelines. The section says why in each case.

## Split text

A track on a text layer can play on its **letters**, its **words** or its **lines** in turn instead of on the whole text. Set **Split** on the track in the inspector, then **From** (first, last or middle) and **Each**, the gap between pieces in milliseconds. The **Type in**, **Word cascade** and **Line by line** presets set this up for you.

Lines are where you put line breaks in the text, so they're the same in the editor and in every export, whatever the fonts or the window's width. A line too long for the box still wraps, and moves as one piece.

- Split text animates opacity, movement, scale, rotation and filters. Fill, drawing and shape play on the whole text.
- Every split track on a text splits it the same way.
- Spaces and line breaks stay as written, so the text wraps where it did. Letters stay together in their words.

In exports, the text's paragraph keeps the whole text for screen readers, and each letter or word is a box the animation moves, hidden from screen readers so the text isn't read twice.

## Following a path

A layer can travel along a path layer beside it, in the same group or on the artboard:

1. Add an SVG from the Layers panel, or use a path that's already there.
2. Select the layer that should move and pick **Along path** under **Animate**.
3. Choose the **Path** on the track, and **Turn with the path** if the layer should face the way it's going.

The track's keys go from 0% at the path's start to 100% at its end, with any ease or spring. The layer's centre follows the path's first outline as it's drawn on the canvas. Following a path takes over the layer's X and Y, and its rotation when it turns, so those can't play in other tracks.

The path can move too. If it slides, turns, scales or changes shape in the same timeline (or in any load timeline, when the layer's is one), the layer follows the path as it is at each moment, and stays on it after arriving for as long as the path keeps moving. To follow a guide nobody sees, [hide](../editor/#lock-and-hide) the path: the layer still follows it, in the editor and in exports.

For playback, the path is sampled every 25 ms into X and Y keys (and Rotate). GSAP exports play them as one tween with array keyframes; Motion exports as value lists. Neither needs a plugin.

## Filters

Blur, brightness, saturation and grayscale animate like any other property; see [the timeline guide](../timeline/#filters).

The decisions behind these are in [ADR 0016](../../decisions/0016-animated-filters/), [ADR 0017](../../decisions/0017-advanced-motion/) and [ADR 0019](../../decisions/0019-layer-visibility-and-motion-gaps/).
