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

## Reuse a motion recipe

Select one or more layers and open **Browse recipes** in the inspector. **Card reveal** accepts rectangles, groups and images. **Hover lift** binds a single layer and reverses when the pointer leaves. **Word reveal** uses a single text layer and keeps the original text available to screen readers.

Open **Bind** to change the order. With three cards, 600 ms duration and 80 ms spacing, the cards start at 0, 80 and 160 ms. The last card finishes at 760 ms. Scrub the preview, compare the original, and choose **Skip** or **Replace** for each occupied track. Review the export target and apply once. Undo restores the full edit.

To reuse your own animation, select one unlocked layer with X, Y or opacity tracks on a single load timeline. Under **Capture selection**, name the recipe and its slot, then choose **Preview capture**. Bind another layer of the same kind to try it. Set duration or spacing and **Save local recipe**. Paths, split text and shared staggers have dependencies that capture cannot carry over.

Choose a named token under a parameter or enter a literal. To make a personal pack, export the default pack, change its ID to `local/my-pack`, edit the literal values and import the JSON. Use milliseconds for durations, pixels for distances and a supported easing value. A token cannot refer to another token. An applied project retains resolved values even if the pack is removed. Reapplying requires another preview and explicit confirmation.

Personal entries stay in this browser. Export them before clearing site data. Each file holds one recipe or pack up to 256 KiB. The library holds up to 64 entries and 1 MiB total. Matching IDs and versions prompt before replacement.

## Compose actions with Sequence

Choose **Sequence** beside **Timing** on a timeline with tracks. Each row starts with the current first visible key. Name rows for the action they represent. Choose an absolute start, a marker, the previous row’s end or another action. **At %** places the row partway through another action. Enter a negative offset for an overlap. Move rows with the arrow buttons to change which action counts as previous. Explicit links follow the named action through reordering.

Try the launch sample in `packages/fixtures/src/choreography/launch.motionstudio.json` in the Motion Studio source tree.

1. Keep Title at zero. For Dashboard, choose Title and set **At %** to 70.
2. For CTA, choose **Previous end** and enter −100 ms. The rows now run from 0–1000, 700–1500 and 1400–1700 ms.
3. Change Title’s duration to 2000 ms. Dashboard starts at 1400 ms. Clear the duration to restore the original spacing. Toggle **Reverse** to mirror the keys and their easing.
4. Choose Dashboard as Title’s start to try a circular dependency. **Go to row** focuses the conflicting control. Restore **Timeline start**, then scrub the source and preview together.
5. **Cancel** leaves the project alone. **Bake sequence** writes one undoable edit. Save, reopen, and adjust the keys with **Retime**. Moving a marker later has no effect on the baked keys.

Use **Timing** for finite playback of an entire load timeline. The transport’s **Loop** only affects preview. Nested groups and partial key ranges are available through the core compiler and MCP. Only the resulting ordinary keys, stagger settings and optional whole-timeline playback are saved.
