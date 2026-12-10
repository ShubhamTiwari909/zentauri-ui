---
version: 1
slug: "apps-editor-src-app-tsx"
primary_target: "apps/editor/src/App.tsx"
related_targets: []
---

## Scope

The editor workspace (apps/editor), Phase 0: a read-only shell showing the "Hero entrance" sample project. Mode: Operate.

## Audience and task

Frontend developers and designers, equal priority, at a 13–16 inch laptop (1280–1512 px wide) in long working sessions. In Phase 0 they read the layout: which element is where, which properties animate, when each key lands. Selecting a layer updates the inspector and highlights its tracks; nothing else is editable yet, and the shell says so.

## Constraints

- Must not read as a clone of Figma or After Effects.
- Standard editor organisation: top bar, layers left, canvas centre, inspector right, full-width timeline below. Standard web controls only.
- Controls that don't work yet are shown disabled with the phase they arrive in, never as working fakes.

## Direction contract

THESIS: The shell is an animator's exposure sheet: time is ruled frame by frame and keys are pencilled marks. It refuses the category default of neutral dark-grey panels, blue selection and diamond keyframes.

OWN-WORLD: Light buff printed-form ground with green-grey printed rules; graphite ink for text and segments; blue pencil for keys and selection; red pencil reserved for the playhead and current time, nothing else. One-pixel rules, 3 px corners, no shadows except the artboard's lift. Archivo for UI with condensed uppercase labels; JetBrains Mono tabular for every time, frame and number.

STORY: The visitor recognises an editor at once, finds the sample project's five layers, reads which tracks animate and when, and understands that Phase 0 is read-only and that GSAP and Motion arrive in Phase 2.

FIRST VIEWPORT: 48 px top bar (product name, file name, read-only status, disabled preview-engine control, current time). Layers 272 px (17rem) left, sharing its width with the timeline label column. Canvas centre: the 1440×900 artboard scaled to fit on a deeper buff well. Inspector 288 px right. Timeline full width, about 272 px tall, at the bottom: track labels aligned under the layers column, one row per track with the layer name on its first row and the value at the playhead; a ruler at 24 fps with heavier footage lines every 12 frames and seconds labelled; each segment a graphite line between blue-pencil key circles; the red-pencil playhead. Signature move: the frame-ruled timeline with circled keys.

FORM: Exposure sheet, candidate 1 on the ordered list (chosen as Impeccable's pick). seed:009f0afbaef129f8

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- Dark variant for low-light sessions: not in Phase 0.
- Frame rate shown in the ruler is 24 fps for display only; the schema stores milliseconds.
