---
title: The project file
description: The .motionstudio.json format, schema version 11, field by field.
---

A project is saved as a `.motionstudio.json` file: one JSON object holding the artboard, its layers and its timelines. It describes the animation independently of any engine, and every export is generated from it.

This page describes **schema version 11**. The schema itself is `ProjectSchema` in `packages/core/src/schema.ts`, and the editor validates every file against it when opening it and after every edit.

## An example

```json
{
  "schemaVersion": 11,
  "project": { "name": "Hello", "width": 800, "height": 450 },
  "elements": [
    {
      "id": "card",
      "name": "Card",
      "type": "rect",
      "frame": { "x": 250, "y": 125, "width": 300, "height": 200 },
      "style": { "backgroundColor": "#3df5a6", "borderRadius": 16 }
    },
    {
      "id": "title",
      "name": "Title",
      "type": "text",
      "content": "Hello",
      "frame": { "x": 280, "y": 200, "width": 240, "height": 48 },
      "style": { "color": "#0b1426", "fontSize": 40, "fontWeight": 700, "textAlign": "center" }
    }
  ],
  "timelines": [
    {
      "id": "intro",
      "name": "Intro",
      "trigger": { "type": "load" },
      "tracks": [
        {
          "id": "card-y",
          "target": "card",
          "property": "y",
          "keyframes": [
            {
              "t": 0,
              "v": 40,
              "ease": { "type": "spring", "stiffness": 200, "damping": 18, "mass": 1 }
            },
            { "t": 800, "v": 0 }
          ]
        },
        {
          "id": "title-opacity",
          "target": "title",
          "property": "opacity",
          "keyframes": [
            { "t": 200, "v": 0, "ease": "easeOut" },
            { "t": 600, "v": 1 }
          ]
        }
      ],
      "markers": [{ "id": "settled", "t": 800, "label": "Settled" }]
    },
    {
      "id": "hover-card",
      "name": "Lift",
      "trigger": { "type": "hover", "target": "card" },
      "tracks": [
        {
          "id": "card-scale",
          "target": "card",
          "property": "scale",
          "keyframes": [
            { "t": 0, "v": 1, "ease": [0.2, 0, 0, 1] },
            { "t": 200, "v": 1.04 }
          ]
        }
      ]
    }
  ]
}
```

## Conventions

- **Ids** are lowercase kebab-case and start with a letter: `card`, `hero-title-2`. Element, timeline, track and marker ids are each unique in their list.
- **Times** are whole milliseconds from the start of the timeline.
- **Colours** are hex: `#rgb`, `#rrggbb` or `#rrggbbaa`.
- **Lengths** are CSS pixels on the artboard.

## Top level

| Field           | Type                      | Notes                                                               |
| --------------- | ------------------------- | ------------------------------------------------------------------- |
| `schemaVersion` | `11`                      | Required. See [versions](#versions).                                |
| `project`       | `{ name, width, height }` | The artboard. `width` and `height` are whole pixels.                |
| `elements`      | Element[]                 | The layers, bottom of the stack first.                              |
| `timelines`     | Timeline[]                |                                                                     |
| `extensions`    | object                    | Optional. Engine-specific extras, by namespace; others are ignored. |

## Elements

Every element has:

| Field      | Type                                                  | Notes                                                                                                            |
| ---------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `id`       | id                                                    |                                                                                                                  |
| `name`     | string                                                | Shown in the Layers panel                                                                                        |
| `type`     | `text`, `rect`, `ellipse`, `group`, `path` or `image` |                                                                                                                  |
| `frame`    | `{ x, y, width, height, rotation? }`                  | Inside a group, `x` and `y` are relative to the group. `rotation` is in degrees, −360 to 360, around the centre. |
| `style`    | Style                                                 | Optional; defaults to `{}`                                                                                       |
| `parentId` | id                                                    | Optional. The group this element sits in.                                                                        |
| `locked`   | `true`                                                | Optional. The canvas can't select or move it, nor anything inside it. Omitted when unlocked.                     |
| `hidden`   | `true`                                                | Optional. Not drawn, nor anything inside it, and left out of exports. Omitted when shown.                        |

And by type:

| Type      | Extra fields                                                                                               |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| `text`    | `content`: the text. It keeps its line breaks and wraps at the frame's width.                              |
| `rect`    | None                                                                                                       |
| `ellipse` | None                                                                                                       |
| `group`   | None. A group draws nothing itself; it moves, scales, rotates and fades its children.                      |
| `path`    | `d`: SVG path data in the coordinates of `viewBox`, `[x, y, width, height]`. Drawn stretched to the frame. |
| `image`   | `src`: the image. Use an embedded data URL for previewing in the editor. `alt`: its text alternative.      |

### Style

All fields are optional. Styles are static; what animates is set by [tracks](#tracks).

| Field             | Type                                                                                                                                                                                   | Notes                                                                                                                                                                              |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `backgroundColor` | colour                                                                                                                                                                                 | The fill                                                                                                                                                                           |
| `gradient`        | `{ type, angle, stops }`                                                                                                                                                               | Drawn over the fill. `type` is `linear` or `radial`. `angle` is in degrees (0 points up, 90 right; default 180), linear only. 2 to 8 `stops` of `{ color, at }`, `at` from 0 to 1. |
| `opacity`         | 0 to 1                                                                                                                                                                                 |                                                                                                                                                                                    |
| `borderRadius`    | number, or `[topLeft, topRight, bottomRight, bottomLeft]`                                                                                                                              |                                                                                                                                                                                    |
| `borderWidth`     | 0 to 64, or `[top, right, bottom, left]`                                                                                                                                               | One width, or one per side                                                                                                                                                         |
| `borderColor`     | colour, or `[top, right, bottom, left]`                                                                                                                                                | One colour, or one per side                                                                                                                                                        |
| `borderStyle`     | `solid`, `dashed` or `dotted`                                                                                                                                                          |                                                                                                                                                                                    |
| `shadows`         | up to 4 of `{ x, y, blur, spread, color, inset? }`                                                                                                                                     | `spread` defaults to 0                                                                                                                                                             |
| `color`           | colour                                                                                                                                                                                 | Text colour                                                                                                                                                                        |
| `fontFamily`      | `system`, `humanist`, `geometric`, `rounded`, `serif` or `mono`                                                                                                                        | System font stacks                                                                                                                                                                 |
| `fontSize`        | number                                                                                                                                                                                 | Pixels                                                                                                                                                                             |
| `fontWeight`      | 100 to 900                                                                                                                                                                             | Whole numbers                                                                                                                                                                      |
| `lineHeight`      | 0.5 to 4                                                                                                                                                                               | A multiple of the font size                                                                                                                                                        |
| `letterSpacing`   | −0.2 to 1                                                                                                                                                                              | In em                                                                                                                                                                              |
| `textAlign`       | `left`, `center` or `right`                                                                                                                                                            |                                                                                                                                                                                    |
| `stroke`          | colour                                                                                                                                                                                 | Paths only                                                                                                                                                                         |
| `strokeWidth`     | 0 to 200                                                                                                                                                                               | Paths only. The stroke keeps its width as the frame scales.                                                                                                                        |
| `strokeLinecap`   | `butt`, `round` or `square`                                                                                                                                                            | Paths only                                                                                                                                                                         |
| `fill`            | colour                                                                                                                                                                                 | Paths only                                                                                                                                                                         |
| `outline`         | `{ width, color, style, offset }`                                                                                                                                                      | A line outside the border: `width` 0 to 64, `style` `solid` (default), `dashed` or `dotted`, `offset` −64 to 64 px from the border (default 0)                                     |
| `fontStyle`       | `normal` or `italic`                                                                                                                                                                   | Text                                                                                                                                                                               |
| `textDecoration`  | `underline` or `line-through`                                                                                                                                                          | Text                                                                                                                                                                               |
| `textTransform`   | `uppercase`, `lowercase` or `capitalize`                                                                                                                                               | Text                                                                                                                                                                               |
| `verticalAlign`   | `top` (default), `middle` or `bottom`                                                                                                                                                  | Where text sits down its box                                                                                                                                                       |
| `padding`         | 0 to 400                                                                                                                                                                               | Text: space between the box and the text, in px                                                                                                                                    |
| `objectFit`       | `cover` (default), `contain` or `fill`                                                                                                                                                 | Images                                                                                                                                                                             |
| `objectPosition`  | `[across, down]`, each 0 to 1                                                                                                                                                          | Images: the point kept in view; `[0.5, 0.5]` when unset                                                                                                                            |
| `filter`          | `{ blur, brightness, contrast, saturate, grayscale }`                                                                                                                                  | Any layer, each optional, applied in that order: `blur` 0 to 200 px; `brightness`, `contrast` and `saturate` 0 to 3 (1 unchanged); `grayscale` 0 to 1                              |
| `backdropBlur`    | 0 to 200                                                                                                                                                                               | Any layer: blurs what's behind it, in px, seen through a translucent fill                                                                                                          |
| `blendMode`       | `multiply`, `screen`, `overlay`, `darken`, `lighten`, `color-dodge`, `color-burn`, `hard-light`, `soft-light`, `difference`, `exclusion`, `hue`, `saturation`, `color` or `luminosity` | Any layer: how its colours mix with what's behind it                                                                                                                               |

## Timelines

| Field      | Type     | Notes                           |
| ---------- | -------- | ------------------------------- |
| `id`       | id       |                                 |
| `name`     | string   |                                 |
| `trigger`  | Trigger  | When it plays                   |
| `tracks`   | Track[]  |                                 |
| `markers`  | Marker[] | Optional; defaults to `[]`      |
| `playback` | Playback | Optional on load timelines only |

### Playback

Open **Timing** on a load timeline. **Total plays** counts the first pass (1–100).
**Direction** is `normal` or `alternate`. **Gap** holds the last pose of each pass for
0–60000 whole milliseconds. Omitting playback gives one normal pass with no gap.
For a 600 ms pass, `{"plays":3,"direction":"alternate","gapMs":100}` finishes at 2000 ms.
The pass includes stagger delays. Alternate reverses the whole group, including easing.
An even alternate count ends at the initial pose. A fade or scale entrance ending hidden
is rejected. Reduced motion in Try and delivery holds the terminal pose.

Keys and markers stay in pass time. Each marker recurs once per pass, mirrored on reverse.
Two occurrences can share an endpoint. Markers beyond a repeated pass block delivery until moved inside it. No event callbacks run. **Align to marker** shifts
the selected tracks once, preserving their spacing. Moving the marker later leaves keys in place.
**Loop** replays the entire sequence in the editor.

Repeated export requires Web Animations, transforms or opacity, up to 50,000 expanded keys
and at most five seconds. For longer sequences use the editor’s Play and Pause controls.
Remove playback before changing to another trigger.

### Triggers

| `type`   | Fields and defaults                                                                |
| -------- | ---------------------------------------------------------------------------------- |
| `load`   | None                                                                               |
| `hover`  | `target`: element id                                                               |
| `click`  | `target`; `action`: `toggle` (default) or `restart`                                |
| `scroll` | `target`; `start`: `[target, viewport]`, default `[0, 1]`; `end`: default `[1, 0]` |
| `view`   | `target`; `inset`: 0 to 0.45, default 0.2; `once`: default `false`                 |
| `pin`    | `length`: 0.5 to 10 windows of scroll, default 2                                   |

A scroll point `[target, viewport]` is reached when the point `target` of the way down the layer (0 its top, 1 its bottom) meets the line `viewport` of the way down the window (0 its top, 1 its bottom). See [Triggers](../../guides/triggers/) for what each does.

### Tracks

| Field       | Type                  | Notes                                                                                                                                                                                                                                                                                |
| ----------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`        | id                    |                                                                                                                                                                                                                                                                                      |
| `target`    | element id            |                                                                                                                                                                                                                                                                                      |
| `property`  | property              | See below                                                                                                                                                                                                                                                                            |
| `keyframes` | Keyframe[]            | At least one, in strictly increasing time                                                                                                                                                                                                                                            |
| `stagger`   | `{ each, from, by? }` | Optional. On a group: animate its children in turn. On a text, with `by` set to `letter`, `word` or `line`: animate its letters, words or lines (split at its line breaks) in turn. `each` is 1 to 5000 ms; `from` is `first`, `last` or `center`.                                   |
| `path`      | `{ target, orient }`  | For an `along` track: the path layer beside it to follow, and whether to turn with it (`orient`, default `false`). If the path moves, turns, scales or changes shape in the same timeline (or any load timeline, for a load timeline), the layer follows it as it is at each moment. |

| Property          | Value                               |
| ----------------- | ----------------------------------- |
| `opacity`         | 0 to 1                              |
| `x`, `y`          | Pixels, added to the frame position |
| `scale`           | 0 or more                           |
| `rotate`          | Degrees, added to `frame.rotation`  |
| `backgroundColor` | Colour                              |
| `draw`            | 0 to 1, paths only                  |
| `shape`           | Path data, paths only               |
| `blur`            | 0 to 200 px                         |
| `brightness`      | 0 to 3 (1 unchanged)                |
| `saturate`        | 0 to 3 (1 unchanged)                |
| `grayscale`       | 0 to 1 (0 unchanged)                |
| `along`           | 0 to 1: along the track's `path`    |

Transforms combine in one fixed order: translate, rotate, scale.

### Keyframes

| Field  | Type                          | Notes                                                     |
| ------ | ----------------------------- | --------------------------------------------------------- |
| `t`    | whole milliseconds, 0 or more |                                                           |
| `v`    | number, colour or path data   | As the property requires                                  |
| `ease` | Ease                          | Optional. Shapes the segment that **starts** at this key. |

An ease is one of:

- a preset: `linear` (the default), `easeIn`, `easeOut` or `easeInOut`;
- a cubic bezier `[x1, y1, x2, y2]`, with `x1` and `x2` from 0 to 1;
- a spring `{ "type": "spring", stiffness, damping, mass }`: stiffness 1 to 1000, damping 1 to 200, mass 0.1 to 20.

### Markers

`{ id, t, label }`: a named point in time, `label` 1 to 40 characters. Markers change no motion; exports carry them as engine labels.

## Rules across the file

Beyond each field's own type, a file is valid only when:

- every `parentId` names a group, and groups don't contain themselves;
- every track and trigger `target` names an element;
- each property of an element is animated by **one timeline at most**, counting the children of staggered tracks;
- `stagger` is used on a group that has children, and never on `shape`;
- `draw` and `shape` animate paths only;
- every key of a `shape` track has the same path commands and number of points as the first;
- a project has at most one `pin` timeline, and a pinned project has no `scroll` or `view` timelines.
- a staggered text track splits by `letter`, `word` or `line`, every split track on a text splits it the same way, and split text animates only opacity, `x`, `y`, `scale`, `rotate` and the filters;
- an `along` track names a sibling path layer, doesn't stagger, and counts as the layer's `x` and `y` (and `rotate` when it turns), so those play in no other track.

## Visual effects

Version 9 introduces direct numeric tracks for `maskRadius` (local pixels), `maskX` and `maskY` (percentages from the top left), `wipe` (percent revealed from the left), `borderRadius` (pixels), `contrast` (0–3) and `strokeWidth` (0–200 pixels). A layer can have one clip shape. Circle center and radius tracks share that shape. A missing center defaults to 50% on that axis. Without a radius track the circle uses the closest side.

`polygonMix`, `gradientMix` and `shadowMix` animate progress from 0 to 1 between two endpoints in the matching `style.effects` field. Use the same number of polygon points (3–32 percentage pairs) or ordered linear gradient stops (2–8 with percentage `at` and hex `color`). The angle moves directly between degree values. Use 350 to 370 for a short clockwise turn. A single outer shadow uses x, y, blur and spread in pixels plus a hex color.

Use **Visual effects** in the Animation inspector to preview a preset. Once applied, select its keys to change values and easing. Export a standalone animation. Repeated timelines and application bindings require simpler properties.

## Native buttons

On an unrotated text or rectangle layer, set `behavior` to `{"version":1,"preset":"magnetic"}`. Use the text or layer name as the accessible label. Only independent opacity tracks may share this layer. Remove hover or click triggers from the layer and its parents first.

Use **Button behavior** in the inspector to simulate events. Apply once, then switch to **Try**. Focus and hover both engage the button. Space and Enter press it and retain native activation. Escape cancels active gestures. Set `engagedScale` and `pressedScale` between 0.8 and 1.2. A linear transition takes `durationMs` (default 150, maximum 2000). Zero means immediate.

- `press` scales on engagement and press. `hoverLift` also rises 6 px on engagement.
- `magnetic` follows a fine pointer within the button, normalizing each offset by the smaller of the half-size and `radiusPx` (default 120).
- `dragX` and `dragY` emit a bubbling `ms-swipe` event after travel reaches `thresholdPx` (default 48) on release. Corresponding arrow keys also emit it. Read `detail.axis`, `direction` (−1 or 1) and `velocity` (px/ms). The host decides what to do.

Visual travel is limited to `maxTravelPx` (0–12 per axis) and returns with a cubic ease-out over `returnMs` (default 450, maximum 2000). Touch and coarse pointers have no travel. Scrolling can cancel a touch gesture. Reduced motion disables movement and scaling.

Choose Vanilla CSS WAAPI JS or React CSS WAAPI TS. For a binding supply a native button with a single block child marked `data-ms-visual` and leave its transform and translate free. The button keeps its hit area, focus and action. Clear the behavior in the inspector to restore a static layer.

## Depth and camera

Open **Depth & camera** in the inspector to preview a move or try one of the four scenes. Applying a demo replaces the current layers and timelines after confirmation. Undo restores the previous project.

The optional `depth` object uses `version: 1`. A positive `durationMs` up to 5000 interpolates linearly to the specified `to` values. Omit the duration for a still pose. Positive Z brings a layer toward the viewer.

- `camera` accepts `perspectivePx` (100–10000), normalized `origin` coordinates, `panX`, `panY`, `dolly` and `zoom`. Animate pan, dolly and zoom with `camera.to`.
- Each entry in `layers` references an element by `id` and accepts `translateZ` in CSS pixels and `rotateX` and `rotateY` in degrees. Animate those values with `to`. Use `backface: "hidden"` for single-axis card flips and `tiltDeg` up to 12 for magnetic buttons.
- Keep filters and clipping on leaves. Leave enough camera clearance throughout the move. Check the final pose for readability because reduced motion skips automatic playback.

Use Reference preview and the standalone Vanilla CSS WAAPI JS export. Other targets reject depth. Remove depth in the inspector to use a flat export.

## Versions

`schemaVersion` changes only with a migration. Files from version 1 to 10 open in this editor and are upgraded as they load; none of the upgrades changes how a project plays. A file from a newer version is refused with a message to update the editor.

| Version | Added                                                                                                                                          | Decision                                                                                                                                                 |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | Layers, tracks, keys and eases                                                                                                                 | [ADR 0001](../../decisions/0001-schema-v0/)                                                                                                              |
| 2       | Markers                                                                                                                                        | [ADR 0005](../../decisions/0005-timeline-depth-and-markers/)                                                                                             |
| 3       | Groups, static rotation, typography, borders, gradients and shadows                                                                            | [ADR 0006](../../decisions/0006-canvas-groups-style-and-library/)                                                                                        |
| 4       | Springs, stagger, hover and click triggers                                                                                                     | [ADR 0008](../../decisions/0008-springs-stagger-and-triggers/)                                                                                           |
| 5       | Paths, `draw` and `shape`; scroll, in-view and pinned triggers                                                                                 | [ADR 0009](../../decisions/0009-paths-scroll-and-presets/), [ADR 0010](../../decisions/0010-try-mode-pinning-and-morphing/)                              |
| 6       | Text styling, image fit, filters, backdrop blur, blend modes, per-side borders and outlines; animated filters, split text and following a path | [ADR 0015](../../decisions/0015-styling-options/), [ADR 0016](../../decisions/0016-animated-filters/), [ADR 0017](../../decisions/0017-advanced-motion/) |
| 7       | Locked and hidden layers; splitting text by line; following a path that moves                                                                  | [ADR 0019](../../decisions/0019-layer-visibility-and-motion-gaps/)                                                                                       |
| 8       | Optional finite playback on load timelines                                                                                                     | [Playback](#playback)                                                                                                                                    |
| 9       | Animated clips, paint effects and structured endpoints                                                                                         | [Visual effects](#visual-effects)                                                                                                                        |
| 10      | Optional native button behaviors                                                                                                               | [Native buttons](#native-buttons)                                                                                                                        |
| 11      | Optional DOM depth and camera                                                                                                                  | [Depth and camera](#depth-and-camera)                                                                                                                    |
