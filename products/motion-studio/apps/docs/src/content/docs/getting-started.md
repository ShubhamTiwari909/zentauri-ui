---
title: Getting started
description: Run the editor locally, open a sample and make your first animation.
---

Motion Studio runs entirely in the browser. There is no account, server or database: projects are kept on your device and in files you save.

## Run the editor

Use Node 24 and pnpm 9 from the Zentauri workspace root.

```bash
pnpm install
pnpm dev:studio
```

Open http://localhost:5173. The editor opens the **Hero entrance** sample.

The **Samples** menu in the top bar has seven projects, each covering a different part of the editor:

| Sample        | What it shows                                                                   |
| ------------- | ------------------------------------------------------------------------------- |
| Hero entrance | A landing-page hero that fades and rises in, element by element                 |
| Product card  | A card that rises, settles its tilt and pops its price badge                    |
| Loading dots  | Three dots bouncing in turn with a colour pulse, made to loop                   |
| Event ticket  | The style set: a tilted group, gradients, shadows, a dashed border, font stacks |
| Pricing card  | Springs, stagger over a nested group, and hover and click timelines             |
| Scroll story  | SVG drawing, a scroll timeline and an in-view timeline                          |
| Shape shift   | Path morphing and a pinned-scroll timeline                                      |

Below them, the **Feature tour** group has six short projects, each showing one part of Motion Studio. Every layer is labelled with the setting it demonstrates, written as it reads in the project file, so you can select it and see the same setting in the inspector and timeline.

| Tour sample      | What it shows                                                                                        |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| Properties       | Every property you can animate, one tile each: opacity, X, Y, scale, rotate, fill colour and filters |
| Easing           | The same move with each preset, a custom curve and two springs, side by side                         |
| Stagger          | A group's layers in turn, from the first, the last or the centre; text by letter, word or line       |
| Triggers         | Hover, click (toggle or restart), in view (every time or once) and scroll. Switch the canvas to Try  |
| Paths and shapes | A stroke drawing itself, an outline morphing into another, and layers following a path               |
| Styles           | Gradients, shadows, borders, outlines, blend modes, backdrop blur, filters, type and image fit       |

Styles also has a locked backdrop and a hidden layer; find both in the Layers panel.

## Make your first animation

1. Press **New** in the top bar, then add a rectangle from the Layers panel.
2. In the inspector, pick **Opacity** under **Animate**. You get a track with two keys, half a second apart, both holding the layer's current value. The second key is selected.
3. Change the selected key's value to 0. The layer now fades out over half a second.
4. Press Space to play, or drag the playhead to scrub.
5. Switch the preview between **Reference**, **GSAP** and **Motion** in the top bar. All three play the same motion.
6. Press **Export**, choose a framework, styling, engine and language, then **Download ZIP**.

In the downloaded folder:

```bash
npm install
npm run dev
```

## Where your work is kept

- **On this device.** Every project you edit is autosaved in the browser shortly after each change. **Projects** in the top bar lists them to open, duplicate or delete.
- **In a file.** **Save** (⌘S) downloads a `.motionstudio.json` file and **Open** (⌘O) loads one. Use files to move a project between devices or to keep it in version control. The format is described in [the project file reference](../reference/project-file/).

## Next

- [The editor](../guides/editor/): layers, the canvas and styles.
- [The timeline](../guides/timeline/): keys, eases, springs, stagger and markers.
- [Exporting](../guides/exporting/): the 96 targets and how to run them.
