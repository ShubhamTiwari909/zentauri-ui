---
title: The timeline
description: Tracks and keys, eases, springs, stagger, markers and playback.
---

A project has one or more **timelines**. Each holds **tracks**, and each track animates one property of one layer through its **keys**. The timeline's tabs, along the top of the timeline panel, switch which timeline the tracks, the inspector and the canvas show. Every project starts with an **On load** timeline; [triggers](../triggers/) add others.

## Start a track

Select a layer and pick a property under **Animate** in the inspector. You get a track with two keys at the playhead and half a second later, both holding the layer's current value, with the second key selected: change its value to animate. **Draw** is the exception: it starts at 0% and draws in to 100% over a second.

### Properties

| Property   | Values                        | Notes                                                                                  |
| ---------- | ----------------------------- | -------------------------------------------------------------------------------------- |
| Opacity    | 0 to 1                        |                                                                                        |
| X, Y       | Pixels                        | Offsets from the layer's position                                                      |
| Scale      | 0 or more                     |                                                                                        |
| Rotate     | Degrees                       | Added to the layer's static rotation                                                   |
| Fill       | A hex colour                  | Interpolated in sRGB                                                                   |
| Draw       | 0 to 1, shown as a percentage | Paths only. See [SVG paths](../svg-paths/)                                             |
| Shape      | SVG path data                 | Paths only. See [SVG paths](../svg-paths/#morphing)                                    |
| Blur       | Pixels, 0 to 200              | Any layer. See [Filters](#filters)                                                     |
| Brightness | 0% to 300%                    | 100% leaves the layer as it is                                                         |
| Saturation | 0% to 300%                    | 100% leaves the layer as it is                                                         |
| Grayscale  | 0% to 100%                    | 0% leaves the layer as it is                                                           |
| Along path | 0% to 100%                    | Travel along a path layer. See [Advanced motion](../advanced-motion/#following-a-path) |

Transforms always combine in the same order, translate, then rotate, then scale, so every engine draws them the same way.

### Filters

Blur, brightness, saturation and grayscale animate on any layer, and each plays on its own keys. A new filter track starts from the layer's own value under **Effects**, so a layer that's already 20% grey starts there. When a filter animates, the layer's other filters stay as set under Effects. In exports, each animated filter plays through a CSS variable that the layer's `filter` reads, so both engines animate it like any other value.

Each property of a layer is animated by **one timeline at most**. If the property already plays in another timeline, the inspector lists it with a **Show** link that switches to that timeline. This keeps triggers from fighting over a value.

## Keys

- **Select** a key by clicking it. Shift-click adds keys; drag across the tracks to box-select.
- **Move** keys by dragging them. Several selected keys move together.
- **Copy and paste** with ⌘C and ⌘V. Pasted keys start at the playhead, on the selected layer.
- **Delete** selected keys with Delete.
- **Snap:** drags snap to the playhead, markers, other keys and the footage lines every half second. Toggle snapping with the magnet in the markers lane.

The timeline shows time at 24 frames a second, and the top bar reads the playhead as seconds and a frame number. Keys are stored in whole milliseconds.

## Eases

An ease belongs to the key where a segment **starts**, and shapes the motion to the next key, as in CSS keyframes. Choose one in the inspector's keyframe section:

- **Presets:** Linear, Ease in, Ease out and Ease in-out.
- **Cubic-bezier:** drag its two handles in the graph editor, or move them with the arrow keys.
- **Spring:** stiffness (1–1000), damping (1–200) and mass (0.1–20), or one of four ready-made feels: Gentle (no bounce), Snappy, Bouncy and Wobbly. The spring editor plots the motion and gives its settle time. A segment that ends before the spring settles cuts the end of the motion short, and the editor marks it. **Fit the segment to its settle time** moves the next key to where the spring settles.

GSAP and Motion both play springs and beziers as previewed. How each engine does it is recorded in [ADR 0008](../../decisions/0008-springs-stagger-and-triggers/).

## Stagger

A track on a group can animate each of the group's layers in turn, instead of the group as a whole. Set **Stagger** on the track to **First**, **Last** or **Middle** (where the order starts) and **Each** to the delay between neighbouring layers in milliseconds. A staggered track's label shows how many layers it animates, for example "Opacity ×3".

A group needs layers in it to stagger, and **Shape** tracks don't stagger. A track on a text layer can split it into letters or words instead: see [split text](../advanced-motion/#split-text).

## Markers

Press M to drop a marker at the playhead, and name it in the markers lane. Markers change no motion: they are named points in time. Exports carry them as engine labels, so your code can jump to them: GSAP's `timeline.addLabel()` and Motion's sequence labels.

## Playback

Play and pause with Space or the Play button, scrub by dragging the playhead, loop, and set the speed to 0.25×, 0.5×, 1× or 2×. The top bar switches the preview between three engines:

- **Reference:** Motion Studio's own player, which defines the correct value of every property at every moment.
- **GSAP** and **Motion:** the real engines, playing the same project as an export would.

The engines are tested against the reference on every sample, so all three match.

## Retime an animation

Choose **Retime** at the right of the timeline tabs. Enter a duration in milliseconds, drag the end handle or select a multiplier. For example, 1.5× stretches a 600 ms reveal to 900 ms. The start stays fixed.

- With no keys selected, timing scales from zero. Marker times and stagger delays scale by default.
- To retime a selection, select keys at two or more different times, even across tracks. Timing scales from the earliest selected key. Marker times and stagger delays stay unchanged unless you select their checkboxes.
- Check **Playback** for the actual end including stagger. Expand **Review timing** to inspect changes. Locked tracks and collisions must be resolved before applying.

Scrub the preview, then switch between **Original** and **Preview**. Both use the same clock time by default. Enable **Match progress** to compare the same percentage of each animation. A scroll trigger keeps its scroll distance.

**Apply timing** records one undo step. **Cancel** or Escape discards the preview. To keep a separate copy of the original, expand **Checkpoints** before applying and choose **Save checkpoint**. **Open copy** restores a checkpoint as a new document. Checkpoints stay in this browser and retain up to ten snapshots within 16 MiB across projects. Download a project file for a permanent backup.
