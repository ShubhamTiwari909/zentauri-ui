---
title: Presets
description: Ready-made animations you can apply to a layer and then edit.
---

Presets are ready-made animations. Select one layer and pick a preset in the inspector's **Presets** section: it becomes ordinary tracks and keys that you can edit like any others, and it is one undo step.

| Group        | Presets                                                                                                                  | Where they go                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| Enter        | Fade in, Slide up, Slide in, Pop in, Drop in, Spin in, Blur in, Type in, Word cascade, Line by line, Draw on, Stagger in | At the playhead, in the timeline being edited       |
| Springs      | Bounce in, Elastic slide, Jelly, Swing                                                                                   | At the playhead, in the timeline being edited       |
| Emphasis     | Pulse, Flash, Shake, Wiggle                                                                                              | At the playhead, in the timeline being edited       |
| Exit         | Fade out, Shrink out                                                                                                     | At the playhead, in the timeline being edited       |
| Interactions | Lift on hover, Grow on hover, Press on click, Reveal in view                                                             | A new timeline of their own, triggered by the layer |

Only presets that suit the layer are shown: **Draw on** for paths, **Type in** and **Word cascade** for text, **Line by line** for text with line breaks, and **Stagger in** for groups with layers in them.

Values are relative to the layer. An entrance ends where the layer already sits, at its own opacity, so you can arrange the final layout first and then animate it in.

A preset follows the same rules as everything else in a project. If it would break one, for example by animating a property that already plays in another timeline, it isn't applied, and the top bar says why.
