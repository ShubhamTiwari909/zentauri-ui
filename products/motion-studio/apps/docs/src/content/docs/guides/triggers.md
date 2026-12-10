---
title: Triggers
description: Load, hover, click, scroll, in-view and pinned-scroll timelines.
---

A timeline's **trigger** says when it plays. Every project has an **On load** timeline. Add others from **+ Add…** at the left of the timeline's tabs, after selecting the layer they listen to. Each gets its own tab, and a row under the tabs edits its trigger as a sentence.

| Trigger       | Plays                                                                   | Listens to          |
| ------------- | ----------------------------------------------------------------------- | ------------------- |
| On load       | Once, when the page loads. All load timelines play together.            | The page            |
| Hover         | Forward while the pointer is over the layer, back when it leaves        | A layer             |
| Click         | Forward, then back on the next click; or from the start on every click  | A layer             |
| Scroll        | In step with the page's scroll between two lines you set                | A layer             |
| In view       | While the layer is in view, back when it leaves; or the first time only | A layer             |
| Pinned scroll | Across a stretch of scroll while the whole animation stays on screen    | The whole animation |

An interaction timeline opens at its start in the editor, so you can scrub it like any other. To feel it as a visitor would, switch the canvas to [Try mode](../try-mode/).

Remember that a property of a layer plays in one timeline at most. A hover timeline that scales a card can't also scale it on load.

## Hover

"Hover on [layer]. Plays on enter, reverses on leave." Leaving part-way reverses from where it is.

## Click

"Click on [layer]. Each click [plays it forward, then back]." The other choice, **plays it from the start**, restarts the timeline on every click.

Exports make the clicked layer a button for every visitor: it can take keyboard focus, Enter and Space press it, it has a pointer cursor, and it is labelled with the layer's name when it has no text of its own.

## Scroll

"Scroll past [layer]. Starts when its [top] reaches [100]% down the window, ends when its [bottom] reaches [0]% down."

Each end of the scroll is a point on the layer (its top, middle or bottom) meeting a line in the window (0% at the top of the window, 100% at the bottom). Between the two, the timeline's time follows the scroll: halfway between them, it is halfway through. The defaults play the timeline from when the layer enters at the bottom of the window to when it leaves at the top.

## In view

"When in view: [layer], Inset [20]%, ☐ Only the first time."

The timeline plays forward while any part of the layer is inside the window, less the inset at the top and the bottom (a fraction of the window's height, up to 45%), and reverses when it leaves. **Only the first time** plays it once and leaves it at its end.

## Pinned scroll

"Pins the animation to the top of the window for [2] windows of scroll, and plays across them."

The whole animation sticks to the top of the window while the page scrolls the set number of window heights (0.5 to 10), and the timeline plays across that scroll. A pinned scroll needs no layer: it pins everything.

Two rules keep pinned pages predictable, and **+ Add…** says why when an option is unavailable:

- A project can pin once.
- A pinned project can't also have scroll or in-view timelines, and the reverse. While the animation is pinned its layers don't move with the page, so the engines would measure them differently.

## Pick a trigger layer that stays put

Scroll and in-view triggers measure where their layer is on the page, and GSAP and Motion measure a moving layer differently. If a scroll or in-view layer moves in its own timeline, the trigger row warns you. Trigger from a layer that doesn't move instead, such as the section or panel around it.

## In exports

- **Hover and click:** event listeners, all removed by `destroy()` in Vanilla and Astro, or when a React component unmounts.
- **Scroll and pinned scroll:** GSAP's ScrollTrigger with `scrub`, or Motion's `scroll()`. A page with scroll, in-view or pinned timelines gets a window's height of room above and below, so the animation can scroll in and out.
- **In view:** a GSAP ScrollTrigger, or Motion's `inView()`.
- **Reduced motion:** when a visitor asks for reduced motion, interactions jump to their end or start instead of animating, and scroll and pinned timelines show their end at once.

The rules behind these choices are in [ADR 0008](../../decisions/0008-springs-stagger-and-triggers/), [ADR 0009](../../decisions/0009-paths-scroll-and-presets/) and [ADR 0010](../../decisions/0010-try-mode-pinning-and-morphing/).
