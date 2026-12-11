---
name: Motion Studio
description: A browser animation IDE drawn as a polar-night instrument panel, with time still ruled frame by frame like an exposure sheet and keys marked in aurora green.
colors:
  surface: "#0b1426"
  well: "#030712"
  raised: "#131c2e"
  row-hover: "#1b2436"
  rule: "#2a3445"
  rule-faint: "#1d2638"
  rule-strong: "#4e5766"
  ink: "#eef2f6"
  ink-soft: "#989fa9"
  accent: "#3df5a6"
  accent-tint: "#1c504c"
  time: "#eef2f6"
  error: "#ff7a93"
typography:
  wordmark:
    fontFamily: "Archivo Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 750
    letterSpacing: "0.01em"
    fontVariation: "'wdth' 82"
  title:
    fontFamily: "Archivo Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: "1.25rem"
  body:
    fontFamily: "Archivo Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: "1.25rem"
    fontFeature: "'tnum' 1"
  label:
    fontFamily: "Archivo Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 650
    lineHeight: "1rem"
    letterSpacing: "0.06em"
    fontVariation: "'wdth' 78"
  data:
    fontFamily: "JetBrains Mono Variable, ui-monospace, SF Mono, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: "1.25rem"
    fontFeature: "'tnum' 1"
  data-small:
    fontFamily: "JetBrains Mono Variable, ui-monospace, SF Mono, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: "1rem"
    fontFeature: "'tnum' 1"
rounded:
  control: "3px"
  key: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  well: "48px"
components:
  panel-header:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    padding: "0 16px"
    height: "40px"
  layer-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 8px"
    height: "32px"
  layer-row-hover:
    backgroundColor: "{colors.row-hover}"
  layer-row-selected:
    textColor: "{colors.accent}"
  field:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.data}"
    rounded: "{rounded.control}"
    padding: "0 8px"
    height: "32px"
  status-tag:
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "2px 8px"
  control-deferred:
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "32px"
  segment-checked:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    padding: "6px 12px"
  time-readout:
    textColor: "{colors.time}"
    typography: "{typography.data}"
  playhead-flag:
    backgroundColor: "{colors.time}"
    textColor: "{colors.surface}"
    typography: "{typography.data-small}"
    rounded: "{rounded.control}"
    padding: "0 6px"
  key-mark:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.key}"
    size: "12px"
  key-mark-selected:
    backgroundColor: "{colors.accent}"
---

# Design System: Motion Studio

## Overview

**Creative North Star: "Nordlys"**

The editor is a polar-night instrument panel: blue-black Polar Night panels, cool one-pixel rules, Frost White for everything written, and a single Aurora Green accent with a strict job. Under the instrument finish it keeps the structure of an animator's exposure sheet. Time is ruled frame by frame, keys are circles on the ruling, and the segment between two keys is a Frost White stroke. The world turns down the usual animation-tool look of neutral dark-grey panels, solid selection fills and diamond keyframes. Native controls are drawn for a dark panel (`color-scheme: dark`), and the only light area is the white artboard page the animation is built on.

Density is that of a working instrument for long sessions on a 13 to 16 inch laptop. Body text is 13 px, rows are 28 to 32 px, and every panel is separated by a one-pixel rule instead of a background change or shadow. Every number that means time, a frame, a coordinate or a value is set in tabular monospace so columns of figures line up as they would on a ruled form.

Controls that are not built yet are drawn as dashed, disabled outlines that name the phase they arrive in. They never pose as working controls.

**Key Characteristics:**

- Polar Night ground with one-pixel cool rules; native controls drawn dark.
- Frost White ink for text, key-to-key segments, checked segments and the Play button.
- Aurora Green for keys, selection, focus and the primary action only; Frost White time marks for the playhead and current time only; Aurora Rose for errors only.
- Condensed uppercase Archivo labels; JetBrains Mono for every number.
- 3 px corners, flat surfaces; the only shadow is the white artboard's lift off the well.

## Colors

A polar-night palette: blue-black panels mixed toward Frost White (or toward black for the well), so the chrome reads as one material, with one aurora accent and one aurora warning.

### Primary

- **Aurora Green** (accent): keyframe circle outlines, filled keys on the selected layer, the selected layer's outline and text, frame ranges in the inspector, focus rings, caret and native accent colour, and the primary action buttons (the top-bar Export and the export panel's Download ZIP), which are solid Aurora Green with Polar Night text.
- **Aurora Wash** (accent-tint): text selection highlight, selected marker tags, and the wash under marquee and box selections.

### Secondary

- **Frost White, time** (time): the playhead line, the playhead frame flag (Polar Night figures on Frost White) and the current-time readout in the top bar. It shares Frost White's value but is a separate token reserved for time. Nothing else.
- **Aurora Rose** (error): error messages, invalid field outlines (kept while the field has focus), export compatibility warnings and the hover on destructive icon buttons. Nothing else.

### Neutral

- **Polar Night** (surface): the base ground for the top bar, layers panel, inspector, ruler, markers lane and side sheets.
- **Deep Night** (well): the canvas well behind the artboard. It is the darkest tone, so the white artboard reads as a page lit on a dark desk.
- **Raised Night** (raised): the timeline body, inspector fields, the graph editor, the code view and unselected key fills. It is a lifted tone for areas you write on.
- **Hover Night** (row-hover): hover fill on rows and tool buttons, and the fill of unselected marker tags.
- **Panel Rule** (rule): every panel border, section divider, field outline and frame column edge.
- **Faint Rule** (rule-faint): single-frame columns in the timeline and dividers between rows inside a group.
- **Footage Rule** (rule-strong): heavier footage columns every 12 frames, minor ruler ticks, the graph editor's linear diagonal, scrollbar thumbs.
- **Frost White** (ink): primary text, key-to-key segments, the checked segment of a segmented control and the Play button.
- **Soft Frost** (ink-soft): labels, secondary values, help text and footage ruler ticks.

### Named Rules

**The Time Rule.** Frost White time marks time and nothing else: the playhead, its frame flag and the current-time readout, always through the `time` token, never `ink`. Never use it for errors, warnings, destructive actions or emphasis; those take Aurora Rose.

**The Accent Rule.** Aurora Green marks keys, selection, focus and the primary action. Selection is an outline in Aurora Green, never a solid accent row fill. The primary action is the one solid Aurora Green button in its region, with Polar Night text.

**The One-Pixel Rule.** Separate regions with a one-pixel rule in a rule colour. Don't separate them with background shifts or shadows.

## Typography

**Display Font:** none. The editor has no display tier.
**Body Font:** Archivo Variable, self-hosted with the width axis (fallback ui-sans-serif, system-ui).
**Label/Mono Font:** JetBrains Mono Variable (fallback ui-monospace, SF Mono).

**Character:** Archivo reads like a grotesque printed on the form. Narrowed on its width axis and set in caps, it gives the sheet's column headings. JetBrains Mono is the pencilled figures: frames, seconds, coordinates and values, always tabular.

### Hierarchy

- **Wordmark** (750, 15 px, width 82%, +0.01em, uppercase): the product name in the top bar only.
- **Title** (600, 13 px, 20 px line): the selected element or project name at the head of the inspector, and layer names on a track group's first row.
- **Body** (400 to 500, 13 px, 20 px line): layer names (500), property names, help text and empty-state sentences.
- **Label** (650, 11 px, 16 px line, width 78%, +0.06em, uppercase, Soft Frost): panel headings (Layers, Timeline, Frame, Style, Animation, Export), element-kind tags, the read-only status tag and deferred-control captions.
- **Data** (JetBrains Mono, 13 px): inspector field values and the current-time readout.
- **Data small** (JetBrains Mono, 11 px): layer counts, track counts, ruler frame and second labels, file name, value columns, frame ranges and the playhead flag.

### Named Rules

**The Tabular Figures Rule.** Every time, frame, coordinate, count and property value is set in JetBrains Mono with tabular figures. Archivo never carries a number that someone might compare down a column.

**The Column Heading Rule.** Uppercase condensed labels head a panel, section or column of the form. They are not decorative lines above a headline.

## Layout

The editor is a fixed five-region grid, the standard arrangement drawn as one form:

- **Columns:** layers 17rem (272 px), canvas flexible, inspector 18rem (288 px).
- **Rows:** top bar 3rem (48 px), workspace flexible, timeline 17rem (272 px) spanning full width.
- **Shared label column:** the timeline's label column is the same 17rem as the layers panel. Track labels sit directly under the layer list, and a layer name, property and current value fit on one 28 px row.
- **Time area:** inset 12 px left and 24 px right of the label column. It is ruled with a faint column for every frame at 24 fps and a heavier footage column every 12 frames (half a second). The ruler labels each footage line as `f12 · 0.5s`. Labels within 6 frames of the playhead flag are hidden so the flag never covers them.
- **Canvas:** the artboard is scaled to fit inside the well with 48 px padding on each side and is never scaled above 100%. Its name, size and zoom are set in small mono below it.
- **Vertical rhythm:** top bar 48 px, panel headers 40 px, controls and layer rows 32 px, timeline track rows 28 px.
- **Spacing:** 4 px steps. Gaps are 8 px within a row and 12 px between top-bar groups. Panels are padded 16 px horizontally, and inspector sections are padded 20 px at the top and 16 px at the bottom.
- **Responsive:** below 1024 px wide the editor is replaced by a centred message asking for a wider window. There is no compressed mobile layout.

## Elevation & Depth

The system is flat. Depth comes from tonal layering of Polar Night: the well is the deepest tone and the timeline and fields are a raised one. Every region is closed by a one-pixel rule.

### Shadow Vocabulary

- **Artboard lift** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.4), 0 12px 32px -8px rgb(0 0 0 / 0.55)`): the canvas artboard only, so the white page reads as lifted off the well.

### Named Rules

**The One Lift Rule.** The artboard is the only element with a shadow. Panels, fields, menus and buttons stay flat and are bounded by rules.

## Shapes

Corners are 3 px on fields, tags, controls, layer rows and the playhead flag. That is almost square, like a printed box on a form. Keys are the only full circles. Borders are always one pixel and solid, except on controls that are not built yet: those use a dashed Footage Rule outline, which is the system's mark for "arrives later". Segments are 2 px Frost White strokes. The playhead is a 2 px Frost White time line.

## Components

### Buttons and deferred controls

Controls are plain and honest about whether they work.

- **Shape:** 3 px corners, 32 px tall, 10 px horizontal padding, a 14 px lucide icon at 1.75 stroke, then the label.
- **Deferred (disabled):** a dashed Footage Rule outline, Soft Frost semibold 11 px text, and a caption that names the arrival phase (for example "Export · Phase 2"), with a not-allowed cursor. A tooltip repeats the phase.
- **Segmented control:** buttons joined in one 3 px outlined group with one-pixel dividers. The checked segment is Frost White with Polar Night text.
- **Transport (timeline header):** 32 px square icon buttons with 3 px corners. Play/Pause is the one solid Frost White button with Polar Night icon; Restart and Loop are bare Frost White icons with a Hover Night hover. Loop, when on, takes the Aurora Green inset outline used for selection. Speed is a native select in Raised Night with mono values (0.25×–2×).

### Status tag

- **Style:** a one-pixel Panel Rule outline, 3 px corners, 2 px by 8 px padding and label type. It states where the work is saved: "Not edited yet", "Saving…", "Autosaved · not in a file" or "Saved to file".
- **Error:** the same tag in Aurora Rose, with the message and a dismiss button, announced as an alert.

### Layer rows

- **Default:** 32 px tall with 3 px corners and 8 px padding. A 14 px element-type icon, then the name in medium body, then a small mono track count (or "static") pushed to the right.
- **Hover:** a Hover Night fill with a colour transition.
- **Selected:** a one-pixel inset Aurora Green outline. The text and count turn Aurora Green, and there is no fill. Several rows can be selected (Shift- or ⌘-click).
- **Tree:** rows list the top of the stack first. A group's row is semibold with an "N inside" count, and its layers follow, indented 16 px per level.
- **Lock and hide:** after the count, two 24 px icon buttons: a lock (Lock or Lock Open, 13 px) and an eye (Eye or Eye Off). They show on row hover or focus and stay shown while on. A hidden layer's row text is Soft Frost. Locked layers take no pointer events on the canvas and show no handles; hidden ones are not drawn.
- **Reorder:** rows drag among their siblings. The drop target shows a 2 px Aurora Green line along its top edge, not a shadow (One Lift Rule).
- **Arrange footer:** a Panel-Rule-topped strip of 28 px icon buttons: Group, Ungroup, a rule, then Bring to front, Bring forward, Send backward and Send to back. Disabled buttons fade to Soft Frost at half strength.
- **Moving into a group:** dragging a row over the middle half of a group's row fills that row with accent at 15% and an inset accent ring; dropping moves the layer inside. Elsewhere on a sibling's row, the accent line above it means a reorder.
- **Layer menu:** right-clicking a layer on the canvas or a row (or Shift+F10 on a focused row) opens a menu for the selection. It is flat like the panels (One Lift Rule): Raised Night, a one-pixel Panel Rule edge, 28 px rows of semibold label text with the shortcut in Soft Frost mono on the right, and Faint Rule separators. Groups of items: the four stacking moves; "Centre on the artboard" (or "in its group") for one layer; Group or Ungroup when they apply; "Move into" each group beside the selection (up to six) and "Move out of" its own; Lock or Unlock and Hide or Show; Duplicate and Delete. Hover and keyboard focus take the row-hover fill; Delete's text turns Aurora Rose. Arrow keys, Home and End move through it, Esc closes it and returns focus, and a click elsewhere closes it.

### Inspector fields

- **Align to the artboard:** under a single layer's Frame fields, six 32 px square buttons align it to the left, centre, right, top, middle or bottom of the artboard, or of its group when it sits in one. They use the align icons of the multi-layer Align section.

- **Style:** 32 px tall, Raised Night fill, one-pixel Panel Rule outline and 3 px corners. A short label in Soft Frost on the left and the value right-aligned in mono, laid out in a two-column grid with 8 px gaps.
- **State:** editable. Each focus is one undo step: everything typed or nudged before the field loses focus merges into it. Focus turns the outline Aurora Green; an invalid value (a malformed hex colour) turns it Aurora Rose, even while the field has focus, and isn't applied.
- **Colour fields:** a 20 px system colour swatch before the hex value, which accepts #rgb, #rrggbb or #rrggbbaa.
- **Opacity:** shown and edited as a percentage (0–100 %), stored as 0–1.
- **Images:** an Alt field and a Soft Frost note of where the picture lives ("Embedded in the project file, 120 KB").
- **Multi-line text:** a Content textarea with the label above it. It grows from 2 to 6 rows and keeps the field's outline and focus rules.
- **Segmented choice:** text alignment uses the same segmented control as the engine switch. The checked segment is Frost White with Polar Night text, and each segment holds a 14 px icon with a spoken label.
- **Section actions:** small Aurora Green text buttons in a section header, such as "Add gradient", "Per corner" and "Add shadow". A Hover Night fill appears on hover.
- **Lists inside a section:** gradient stops (colour, position %, remove) and shadows (X, Y, Blur, Spread, colour, Inset, remove) are separated by faint rules, not nested cards. A remove button that would break a rule is disabled, for example the last two gradient stops.
- **Several layers:** the inspector header reads "N layers · Selection". Align is a row of six 32 px outlined icon buttons. Below it, "Space across" and "Space down", then Group, Duplicate and Delete. Delete turns Aurora Rose on hover.

### Panel headers and sections

- **Panel header:** 40 px tall, closed by a Panel Rule. A label-caps heading sits on the left and a small mono count or detail on the right. The Layers header ends with four 28 px icon buttons that add text, a rectangle, an ellipse or an image.
- **Top bar file group:** Projects, New, Open and Save as icon-and-label tool buttons, then a native Samples select that opens a sample project, with the samples and the feature tour in two option groups. Projects keeps a Hover Night fill while its panel is open. Below 1280 px the buttons show only their icons (names kept for screen readers, titles as tooltips) so the bar fits a 1024 px window.
- **Preview engine:** a segmented control of Reference, GSAP, Motion and Web Animations. Below 1280 px the long names shorten to "Ref." and "WAAPI" (the full names stay for screen readers and as tooltips), segments tighten to 8 px padding and the bar's gaps to 8 px.
- **Inspector section:** label-caps heading, content below, closed by a Panel Rule. Track lists inside a section are divided by faint rules.

### Timeline (signature component)

The frame-ruled exposure sheet.

- **Ruler:** Polar Night, 40 px tall. Minor ticks are 6 px in Footage Rule at 60%, footage ticks are 12 px in Soft Frost, and footage labels are in small mono. The ruler is the playhead slider: drag it (or any track's time area) to scrub, snapped to frames; Arrow keys step one frame, Shift+Arrow one footage step, Home and End jump to the ends. The cursor is ew-resize over every scrubbable area.
- **Track rows:** 28 px rows on Raised Night. The layer name (title weight, with its type icon) sits on the first row of its group only, followed by the property and its value at the playhead in mono, updated live. Faint rules separate rows within a group and Panel Rules separate groups. The selected layer's name is underlined in Aurora Green.
- **Segments:** a 2 px Frost White line from key to key, with the ease name in tiny Soft Frost mono above its start.
- **Keys:** 12 px circles with a 1.5 px Aurora Green outline on a Raised Night fill. They fill solid Aurora Green when their layer is selected. A key is a button: click selects it (a 2 px Aurora Green ring at a 2 px offset), drag moves it frame by frame without passing its neighbours, and each drag is one undo step.
- **Add key:** hovering or focusing a track row swaps its value for a small outlined "+ Key" button in Aurora Green that adds a key at the playhead.
- **Playhead:** a 2 px Frost White time line through the track area under a Frost White time flag in the ruler that shows the current frame in Polar Night mono.
- **Markers lane:** a 28 px Polar Night row under the ruler. The label column holds "Markers", an add-marker flag button and the snapping magnet (Aurora Green inset outline when on). Each marker is a tag: a 1 px Frost White left edge (the marker's exact time) on Hover Night with its label in semibold label type; selected, it takes the Aurora Green edge, Aurora Wash and inset outline. A dashed Soft Frost line carries each marker down through the tracks.
- **Selection:** several keys can be selected. Selected keys fill Aurora Green and wear the 2 px Aurora Green ring. A box drag in empty time draws a dashed Aurora Green rectangle on an Aurora Wash.
- **Snapping:** while a drag holds a snap, a dashed Aurora Green guide runs through the tracks at that time.

### Timeline strip

- A 32 px Polar Night row at the top of the timeline panel. The label column holds "Timelines" in label caps and a 96 px **+ Add…** menu: Hover, Click, Scroll, In view or Pinned scroll, each with a short line on what it does. The first four start a timeline on the selected layer; Pinned scroll pins the whole animation and needs no layer. An option that can't be added is disabled, and its line says why: "select a layer first", "already pinned", "not with scroll or in-view timelines" or "not in a pinned project".
- **Tabs:** one 24 px label-type tab per timeline: "On load · Intro", "Hover · Plan card", "Scroll · Chart line", "In view · Badge label". The active tab takes the selected-row treatment: Aurora Green text and a one-pixel inset Aurora Green outline, never a fill. Switching tabs changes what the tracks, the inspector's animation list, the canvas and playback show. An interaction opens at its start; the load timeline opens at its end.
- **Trigger row:** while an interaction is active, a 36 px row under the strip edits its trigger. The label column holds "Trigger" and a Name field. The rest of the row reads as a sentence:
  - "Hover on [layer]. Plays on enter, reverses on leave."
  - "Click on [layer]. Each click [plays it forward, then back]."
  - "Scroll past [layer]. Starts when its [top] reaches [100]% down the window, ends when its [bottom] reaches [0]% down."
  - "When in view: [layer], Inset [20]%, ☐ Only the first time."
  - "Pins the animation to the top of the window for [2] windows of scroll, and plays across them."
  - It ends with a delete button that turns Aurora Rose on hover.
  - When a scroll or in-view layer moves in its own timeline, an Aurora Rose note says that this moves the line it's measured by.

### Spring editor

- **Feel:** a row of four 28 px segment buttons over the plot, Gentle, Snappy, Bouncy and Wobbly, each setting stiffness, damping and mass at once. The one matching the current spring wears the selected-row outline in Aurora Green; changing a field by hand clears it.
- When a key's ease is **Spring**, it replaces the graph editor. Its plot is a Raised Night figure in the graph editor's style:
  - the motion as a 2 px Frost White stroke, in real time from rest;
  - the target as a dashed Footage Rule line, the baseline in Faint Rule;
  - the settle time as a dotted Footage Rule line;
  - the segment's end as a dashed Aurora Green line (it marks the next key).
- **Caption:** a mono caption reads "settles 0.64 s" and "ends 0.60 s". The end turns Aurora Rose when it comes before the settle, which cuts the last of the motion.
- **Fields:** Stiffness, Damping and Mass sit two across. Below them, a sentence gives the settle time and bounce in mono, and a text action fits the segment to the settle time.

### Stagger fields

- On a group's track in the inspector's animation list:
  - a **Stagger** select: Off, First, Last or Middle;
  - an **Each** field in ms;
  - when stagger is off, a soft note on what the track does instead.
- A staggered track's property label in the timeline reads "Opacity ×3": the count of layers, in mono.
- The animation section's header names the timeline being edited, in Soft Frost label type. Under the track list, a property already playing in another timeline is listed with a **Show** link that switches to it.

### Styling sections (schema v6)

- **Text:** after Align, a **Style** row of three toggles drawn like a segmented control (Italic, Underline, Strikethrough icons; a checked one is Frost White with Polar Night ink), a **Case** select (As typed, UPPERCASE, lowercase, Capitalised Words), a **Place** segmented control for top, middle or bottom, and **Padding** in px.
- **Image:** a section for image layers with a **Fit** select (cover, contain or stretch) and, unless stretched, a Soft Frost line explaining the focal point over **Across** and **Down** percentage fields.
- **Effects:** the last section for every layer: a **Blend** select, then one row each for Blur, Backdrop blur, Brightness, Contrast, Saturation and Grayscale. These rows use the wide 96 px label column so the names read in full, with the value right-aligned in mono and its unit in Soft Frost. A Soft Frost note says backdrop blur shows through a translucent fill.
- **Border:** the header carries **Per side** beside **Per corner**. Per side turns the width field into a two-by-two grid (Top, Right, Bottom, Left); **Colour per side** under the colour does the same for colours. Below the radius, an **Outline** label-caps row with **Add outline** or **Remove outline**; an outline has Width and Offset two across, then Style and Colour.

### Advanced motion fields

- **Parallax:** a section after Presets for one layer: a **Drift** segmented control (Up and down, Sideways), a **Depth** field (−100% to 100%) and a Soft Frost line on what depth does that way. When the layer can't drift the chosen way (its Y or X plays elsewhere), the reason replaces the depth in Soft Frost; when it can't take a depth at all (it measures the scroll, or the project pins), the section is only that reason.
- **Split:** on a text layer's track in the animation list, a **Split** select (Off: the text as one, Letters in turn, Words in turn, Lines in turn; a way the text can't be split is disabled), then **From** and **Each** two across when split.
- **Along a path:** on an Along path track, a **Path** select of the path layers beside the layer, a **Turn with the path** checkbox in Aurora Green, and a Soft Frost line on what the layer's centre follows.

### Stroke fields and SVG import

- A path layer's inspector replaces Fill, Border and Shadows with a **Stroke** section: Colour, then Width and Cap (Round, Flat, Square) two across, then Fill when it has one (the "Add fill" action), then Opacity. A soft note points to **Draw** under Animate. Draw reads as a percentage, like opacity, and a new Draw track runs 0% to 100% over a second.
- The Layers header gains a fifth 28 px add button, **Add SVG**, with the path icon. An imported file with one shape adds one path; with several, a group named after the file. A transform the import couldn't apply is reported in the top bar's message tag.
- **Morph:** under the stroke fields, a text action "Morph to an SVG shape…" opens a file picker. The file's first shape becomes a Shape key at the playhead, and every key is resampled to 48 points to match. A Shape key's value field reads "Shape · 48 pts" in place of a number, with a soft note pointing back to the action. A morph that can't be added (its shape plays in another timeline) says why in the top bar's message tag.

### Presets

- A **Presets** section under the animation list, for a single selected layer. Label-type group headings (Enter, Springs, Emphasis, Exit, "Interactions · each makes its own timeline") sit over wrapping 28 px chips: Raised Night, a one-pixel Panel Rule outline, semibold label text that turns Aurora Green on hover. Each chip's title gives its one-line description. Only presets that suit the layer show: Draw on for paths, Stagger in for groups with layers.
- A preset that can't be applied says why in the top bar's message tag, in the schema's words.

### Graph editor

- A Raised Night figure in the inspector's keyframe section: the unit square in Panel Rule, quarter lines in Faint Rule, a dashed Footage Rule diagonal for linear, the curve as a 2 px Frost White stroke and its handle lines in Soft Frost. The two control points are 12 px Aurora Green circles that drag or take arrow keys; the end points are small Frost White dots. A mono caption reads the four values.

### Export panel

- **Sheet:** a side sheet 50 rem wide over the canvas, inspector and timeline. It is flat and bounded by a Panel Rule (no shadow, per the One Lift Rule). Esc closes it.
- **Choices:** four segmented controls in a label-caps grid: Framework (Vanilla, React, Vue, Svelte, Astro), Styling (CSS, Tailwind v4, CSS Modules; a styling the framework doesn't take is disabled, faded to Soft Frost at half strength, with the reason as its tooltip), Engine and Language (JavaScript, TypeScript). The checked segment is Frost White with Polar Night text, and every choice is remembered on this device.
- **Compatibility line:** the line below says whether the engine plays the project as previewed, and gives the `npm install` command for adding the animation to an existing project.
- **File tree:** a 13 rem column of mono rows grouped under Soft Frost folder headings (`src/components/`). The open file wears the selected-row outline in Aurora Green, and the animation's file carries an Aurora Green "Main" tag.
- **Code:** the path, Copy and Download sit in a 36 px bar. The formatted code is in mono without ligatures on Raised Night, with a sticky Soft Frost line-number gutter divided off by a faint rule.
- **Footer:** one line on how to run the project, then the Aurora Green primary button "Download ZIP · N files" with Polar Night text.

### Update notice

- When a new version of the editor has downloaded, a tag appears beside the save status in the top bar, in the save status's outline: a one-pixel Panel Rule, label type in Frost White, a 12 px refresh icon and "A new version is ready". It ends in a semibold **Reload** text button with the row-hover fill on hover. Reload reads "Reloading…" while it saves and switches.
- It isn't Aurora Green, which is kept for keys, selection, focus and the primary action, and it never interrupts: it stays until the person chooses to reload.

### App icon

- A Polar Night tile with the timeline's own mark: a Frost White ease curve from an Aurora Green key outline (lower left) to a filled Aurora Green key (upper right). Installed icons use a 22% corner radius; the maskable and Apple touch versions run full bleed and keep the mark inside the central 80%. The favicon draws the same mark with heavier strokes so it holds at 16 px.

### Docs site

- `apps/docs` (Starlight) wears the same palette. Dark mode maps Starlight's grey scale onto the editor's tokens: Polar Night as the page, Raised Night for the nav and sidebar, Panel Rule and Footage Rule for hairlines, Soft Frost and Frost White for text, with Aurora Green as the accent. Light mode keeps those hues on white, with a deeper green for links and the current page so they read at body size.
- Headings use Archivo at a 90% width, a step toward the editor's condensed brand cut; code uses JetBrains Mono.

### Projects panel

- A flat side sheet from the left edge, 24 rem wide, over the layers panel and canvas, bounded by a Panel Rule. Its header reads "Projects on this device" with a mono count, and Esc closes it. A Soft Frost note says what is kept and how to move a project between devices.
- **Rows:** the project name in semibold, then a mono line ("5 layers · edited 3 minutes ago"), then 28 px Duplicate and Delete icon buttons. The open project wears the selected-row outline, with its name and an "Open" label-caps tag in Aurora Green. Its Delete is disabled. Delete asks first and turns Aurora Rose on hover.
- **Empty:** "Nothing kept yet. Edit a sample or start a new project and it appears here."

### Canvas

- **Well:** Deep Night. Clicking it clears the selection, and dragging from it draws the marquee: a dashed 1 px Aurora Green box on an Aurora Wash.
- **Artboard:** a white page shown at its authored size and scaled to fit. It is the only element with the artboard lift. A selected element gets a 1.5 px Aurora Green outline at a 2 px offset, both corrected for zoom so they stay that size on screen. The outline is drawn on an overlay that follows the layer's transform, so it rotates and scales with the layer and with any group around it.
- **Handles:** a single selected layer gets eight 9 px square handles: Raised Night with a 1.5 px Aurora Green edge, at the corners and edge midpoints. The cursor matches the edge. A round, solid Aurora Green rotate handle sits 24 px above the top edge, joined to it by a thin Aurora Green stem.
- **Guides:** while a move snaps, dashed 1 px Aurora Green lines run across the whole artboard at the snapped edge or centre.
- **Preview lock:** handles show only in the Reference preview. The caption under the artboard adds "switch the preview to Reference to edit on the canvas" otherwise.
- **Mode switch:** a 28 px segmented control at the well's top-left, 12 px in: **Edit** (pencil) and **Try** (pointer). Polar Night segments with semibold label text, divided by a Panel Rule; the checked one is Frost White with Polar Night text. Choosing Try pauses playback and switches the preview to Reference.
- **Try canvas:** the same artboard, live and without handles, outlines or guides. Load timelines play on entry, hover and click play their timelines, and a clickable layer takes the pointer cursor and keyboard focus. When the project scrolls, the well scrolls like a window with a window's height of room above and below; a pinned project's artboard sticks to the well's top. Beside the switch, a **Replay load** button (counter-clockwise arrow). A caption at the bottom right reads "Hover, click and scroll as a visitor would. Esc goes back to editing."

## Do's and Don'ts

### Do:

- **Do** separate every region with a one-pixel rule in Panel Rule (or Faint Rule within a group).
- **Do** set every time, frame, count and value in JetBrains Mono with tabular figures.
- **Do** keep the timeline label column the same width as the layers panel (17rem) so tracks line up under their layers.
- **Do** rule the time area at 24 fps for display, with a heavier footage line every 12 frames.
- **Do** draw unbuilt controls as dashed, disabled outlines that name the phase they arrive in.
- **Do** show selection as an Aurora Green outline or underline, and turn keys solid Aurora Green only for the selected layer.
- **Do** use 3 px corners everywhere except keys.

### Don't:

- **Don't** use the Frost White time token for anything other than the playhead, its flag and the current-time readout.
- **Don't** draw keyframes as diamonds or selection as a solid accent row fill.
- **Don't** add shadows to panels, fields, menus or controls; the artboard lift is the only shadow.
- **Don't** turn the chrome into neutral dark-grey panels; the ground is blue-black Polar Night.
- **Don't** fake a working control; a disabled control states the phase it arrives in.
- **Don't** set numbers in Archivo.
