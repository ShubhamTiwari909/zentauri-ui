---
title: The editor
description: Layers, the canvas, groups and styles.
---

The editor has four areas: the **Layers** panel on the left, the **canvas** in the middle, the **inspector** on the right and the **timeline** along the bottom. The top bar holds the file actions, the sample menu, undo and redo, the preview engine, the current time and **Export**.

![The editor with the Pricing card sample open: the Layers panel on the left listing its groups, the card selected on the canvas with its handles, the inspector on the right with its animation and presets, and the timeline along the bottom with three timeline tabs and the card's tracks.](../../../assets/editor.png)

## Layers

The Layers panel adds layers and lists them, the top of the stack first.

| Layer     | What it is                                                                                          |
| --------- | --------------------------------------------------------------------------------------------------- |
| Text      | A block of text that keeps its line breaks and wraps at its frame's width                           |
| Rectangle | A box with a fill, border, corner radius, gradient and shadows                                      |
| Ellipse   | The same, drawn as an ellipse                                                                       |
| Image     | A picture from your device, embedded in the project file as a data URL, with alt text               |
| SVG       | The shapes of an SVG file, as path layers you can draw on or morph (see [SVG paths](../svg-paths/)) |
| Group     | Layers that move, scale, rotate and fade together. A group draws nothing itself.                    |

Drag rows to reorder the stack, or use the buttons under the list: Bring to front, Bring forward, Send backward and Send to back (⇧⌘], ⌘], ⌘[ and ⇧⌘[). To use a rectangle as a background behind other layers, send it to the back. ⌘D duplicates the selection and Delete removes it.

**Right-click** a layer, on the canvas or in the list, for a menu of the same moves, plus centring it on the artboard, grouping, locking, hiding, duplicating and deleting. On a focused row, Shift+F10 opens it from the keyboard.

### Lock and hide

Each row has a lock and an eye, which show when you point at the row and stay shown while they're on. ⇧⌘L and ⇧⌘H lock and hide the selection, or unlock and show it.

- **Locked** layers stay put on the canvas: clicks go through them to what's behind, so a background rectangle doesn't get in the way while you arrange the layers in front of it. You can still select a locked layer in the list and edit it in the inspector, but it can't be dragged, resized or nudged.
- **Hidden** layers aren't drawn, in the editor or in Try mode, and [exports leave them out](../exporting/#what-you-get). A layer following a hidden path still follows it.

Locking or hiding a group does the same to everything in it.

### Groups

Select several layers and press ⌘G to group them; ⇧⌘G ungroups. Inside a group, a layer's position is relative to the group's top-left corner, so moving the group moves everything in it. A track on a group can also [stagger](../timeline/#stagger) across its layers.

To put a layer into a group that already exists, drag its row onto the middle of the group's row in the Layers panel (the row lights up), or right-click it and choose **Move into** a group beside it. **Move out of** the group takes it back out. Either way the layer stays where it is on the artboard. A move that would break the animation is refused, with the reason in the status bar: for example, a layer leaving the path it follows, or joining a group whose staggered track can't play on it.

## The canvas

The canvas shows the artboard at its authored size, scaled to fit.

- **Select** a layer by clicking it. Shift-click adds to the selection, and dragging from the empty area around the artboard draws a marquee.
- **Move** by dragging. Moves snap to the artboard and to other layers' edges and centres, with a guide showing the snap. Hold Alt to place freely. Arrow keys nudge the selection 1 px, or 10 px with Shift.
- **Resize** from the eight square handles.
- **Rotate** from the round handle above the layer. Hold Shift to snap to 15°.
- **Align** one layer to the artboard from the buttons under its Frame fields: left, centre, right, top, middle or bottom. A layer in a group aligns within the group.
- **Align and distribute** several layers from the inspector: left, centre, right, top, middle and bottom edges, and even spacing across or down.

Handles appear only while the preview engine is **Reference**. GSAP and Motion previews play the same motion, but the canvas is edited through the reference player.

The canvas also has a **Try** mode, where it runs as a live page and hover, click and scroll play their timelines. See [Try mode](../try-mode/).

## Styles

The inspector edits the selected layer's frame (X, Y, width, height and rotation) and its style. Styles are static: they set how a layer looks before and after it animates.

| Group   | Settings                                                                                                                                                                                                                                                      |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text    | Font (System sans, Humanist, Geometric, Rounded, Serif or Monospace), size, weight, line height, letter spacing, alignment and colour; italic, underline or strikethrough; letter case; where the text sits down its box (top, middle or bottom); and padding |
| Fill    | A colour, and a linear or radial gradient of 2 to 8 stops drawn over it                                                                                                                                                                                       |
| Border  | Width and colour, for all sides or each side, and style (solid, dashed or dotted); one corner radius or one per corner; and an outline with an offset                                                                                                         |
| Image   | Fit (cover, contain or stretch) and the focal point kept in view                                                                                                                                                                                              |
| Effects | For any layer: a blend mode, blur, backdrop blur (frosted glass through a translucent fill), and brightness, contrast, saturation and grayscale                                                                                                               |
| Shadows | Up to four, each with an offset, blur, spread, colour, and inset if you want it                                                                                                                                                                               |
| Stroke  | For paths: colour, width, cap (round, flat or square) and an optional fill                                                                                                                                                                                    |
| Opacity | The layer's resting opacity                                                                                                                                                                                                                                   |

Fonts are system font stacks, so exports need no font files.

What can be animated is listed in [the timeline guide](../timeline/#properties). Everything else in this table is a static style.

## Compose a scene

Choose **Compose scene** at the top of the Inspector. Start with a hero, feature grid, product showcase or call to action. Edit the heading, supporting text and action label. You can use the dashboard illustration or choose an embedded image with a description. Adjust the font stack, colors, spacing, type scale, alignment and vertical distribution.

Compare A and B at 1440, 768 and 375 pixels. The desktop hero has two 624 px columns at the default spacing. The mobile version uses a single 335 px column. The layout switches margins at 600 and 960 px. Each preview is an independent artboard with ordinary editable layers. The exported page keeps the chosen size when the window changes.

Review **Findings** at each width. The editor measures text after fonts load, keeps your copy intact and flags overlap, off-screen content, hidden layers and overflow. Solid text colors are checked against a contrast ratio of 4.5 to 1, or 3 to 1 for large text (24 px or 18.67 px bold). Review gradients, transparency, language direction, platform font differences and the suggested focal point yourself. Motion checks sample load translation and opacity, including the last fifth of playback.

- **Save a copy** downloads the selected project without editing the current document.
- **Save all sizes** downloads a ZIP with all six projects and a review file containing the role IDs, bounds, findings and export analysis for each project.
- **Apply scene** changes the current document in one undo step. Replacing unrelated layers and timelines requires explicit selection. Locked layers prevent replacement.

When reopening a generated project, **Fit existing layers** keeps the scene IDs and timelines. Use **Pin visual** to preserve its current frame. Review any proposed resets before changing templates. To start over, clear **Fit existing layers** and save a separate copy. The brief and pin choices are session controls. Saved files contain resolved layers.
