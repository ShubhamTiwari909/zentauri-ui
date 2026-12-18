import {
  effectNames,
  EFFECT_LABELS,
  BLEND_MODES,
  BRAND,
  FONT_STACK_IDS,
  PROPERTIES,
  ProjectSchema,
  SCHEMA_VERSION,
  type PropertySpec,
} from "@motion-studio/core";
import { EXPORT_TARGETS, targetId } from "@motion-studio/exporters";
import { z } from "zod";

/**
 * What a model needs to write a valid project, by topic. The tables that list closed sets
 * (properties, blend modes, font stacks, export targets) are generated from the packages, so
 * they can't drift from the schema; the prose follows the project-file reference in the docs.
 */

const list = (values: readonly string[]) => values.map((value) => `\`${value}\``).join(", ");

function propertyRange(spec: PropertySpec): string {
  if (spec.kind === "color") return "hex colour";
  if (spec.kind === "path") return "SVG path data";
  const min = "min" in spec ? spec.min : undefined;
  const max = "max" in spec ? spec.max : undefined;
  const range =
    min !== undefined && max !== undefined
      ? `${min} to ${max}`
      : min !== undefined
        ? `${min} or more`
        : "any number";
  return spec.unit === "none" ? range : `${range} (${spec.unit})`;
}

const PROPERTY_NOTES: Record<keyof typeof PROPERTIES, string> = {
  ...EFFECT_LABELS,
  opacity: "",
  x: "Added to the frame's x",
  y: "Added to the frame's y",
  scale: "1 is the frame's size",
  rotate: "Added to `frame.rotation`",
  backgroundColor: "The fill",
  draw: "How much of the stroke is drawn. Paths only",
  shape: "Morphs the outline. Paths only; every key has the same commands and point count",
  blur: "Filter",
  brightness: "Filter; 1 unchanged",
  saturate: "Filter; 1 unchanged",
  grayscale: "Filter; 0 unchanged",
  along: "Progress along the path named by the track's `path`",
};

const propertyTable = [
  "| Property | Value | Default | Notes |",
  "| --- | --- | --- | --- |",
  ...Object.entries(PROPERTIES).map(
    ([name, spec]) =>
      `| \`${name}\` | ${propertyRange(spec)} | \`${JSON.stringify(spec.default)}\` | ${PROPERTY_NOTES[name as keyof typeof PROPERTIES]} |`,
  ),
].join("\n");

const OVERVIEW = `# ${BRAND.name} projects

A project is one JSON object, saved as a \`${BRAND.projectFileExtension}\` file, that describes an animation independently of any engine: an artboard, its layers ("elements") and its timelines. Every export is generated from it.

\`\`\`json
{
  "schemaVersion": ${SCHEMA_VERSION},
  "project": { "name": "Hello", "width": 800, "height": 450 },
  "elements": [
    { "id": "card", "name": "Card", "type": "rect",
      "frame": { "x": 250, "y": 125, "width": 300, "height": 200 },
      "style": { "backgroundColor": "#3df5a6", "borderRadius": 16 } }
  ],
  "timelines": [
    { "id": "intro", "name": "Intro", "trigger": { "type": "load" },
      "tracks": [
        { "id": "card-y", "target": "card", "property": "y",
          "keyframes": [ { "t": 0, "v": 40, "ease": "easeOut" }, { "t": 600, "v": 0 } ] }
      ] }
  ]
}
\`\`\`

Conventions:

- \`schemaVersion\` is ${SCHEMA_VERSION}. Load timelines may include playback {plays:1..100,direction:"normal"|"alternate",gapMs:0..60000}. The first pass counts. Each gap holds the previous pose. Alternate reverses the entire stagger, ending at the initial pose for even counts. Markers use pass time. Repeated exports require Web Animations, transforms or opacity, at most 5000 ms total and up to 50000 expanded keys. Use setPlayback or alignMarker in batch edits. Older files are migrated when they load; newer ones are refused.
- Ids are lowercase kebab-case and start with a letter (\`card\`, \`hero-title-2\`). Element, timeline, track and marker ids are each unique in their list.
- Times are whole milliseconds from the start of the timeline. Lengths are CSS pixels on the artboard.
- Colours are hex only: \`#rgb\`, \`#rrggbb\` or \`#rrggbbaa\`.
- Elements are listed bottom of the stack first.
- Styles are static. Only tracks animate, and a track animates one property of one element.`;

const ELEMENTS = `# Elements

Every element has \`id\`, \`name\` (shown in the Layers panel), \`type\`, \`frame\` and an optional \`style\` (defaults to \`{}\`).

- \`frame\`: \`{ x, y, width, height, rotation? }\`. \`width\` and \`height\` are positive. \`rotation\` is static, in degrees, −360 to 360, around the centre. Inside a group, \`x\` and \`y\` are relative to the group's top-left corner.
- \`parentId\`: optional; the group the element sits in. Its parent must be a \`group\`, and groups can't contain themselves.
- \`locked: true\`: optional; the canvas can't select or move it. Omit it when unlocked.
- \`hidden: true\`: optional; not drawn and left out of exports. Omit it when shown.

| \`type\` | Extra fields |
| --- | --- |
| \`text\` | \`content\`: the text. Keeps its line breaks and wraps at the frame's width. |
| \`rect\` | none |
| \`ellipse\` | none |
| \`group\` | none. Draws nothing itself; moves, scales, rotates and fades its children together. The hover or click target for a card. |
| \`path\` | \`d\`: SVG path data in the coordinates of \`viewBox\` \`[x, y, width, height]\`, drawn stretched to the frame. |
| \`image\` | \`src\` (usually a data URL or an https URL) and \`alt\`. |

No other fields are allowed: objects are strict, so a misspelt key is an error.`;

const STYLES = `# Styles

All optional, all static (animate with tracks instead).

| Field | Value | Notes |
| --- | --- | --- |
| \`backgroundColor\` | colour | The fill |
| \`gradient\` | \`{ type: "linear" \\| "radial", angle?, stops }\` | Drawn over the fill. \`angle\` 0 to 360 (0 up, 90 right; default 180), linear only. 2 to 8 \`stops\` of \`{ color, at }\`, \`at\` 0 to 1 |
| \`opacity\` | 0 to 1 | |
| \`borderRadius\` | number, or \`[tl, tr, br, bl]\` | |
| \`borderWidth\` | 0 to 64, or \`[top, right, bottom, left]\` | |
| \`borderColor\` | colour, or \`[top, right, bottom, left]\` | |
| \`borderStyle\` | \`solid\`, \`dashed\`, \`dotted\` | |
| \`shadows\` | up to 4 \`{ x, y, blur, spread?, color, inset? }\` | |
| \`outline\` | \`{ width, color, style?, offset? }\` | width up to 64; offset −64 to 64 |
| \`color\` | colour | Text colour |
| \`fontFamily\` | ${list(FONT_STACK_IDS)} | System font stacks; no font files |
| \`fontSize\` | number | px |
| \`fontWeight\` | 100 to 900 | whole numbers |
| \`lineHeight\` | 0.5 to 4 | multiple of the font size |
| \`letterSpacing\` | −0.2 to 1 | em |
| \`textAlign\` | \`left\`, \`center\`, \`right\` | |
| \`verticalAlign\` | \`top\`, \`middle\`, \`bottom\` | Text |
| \`padding\` | 0 to 400 | Text, px |
| \`fontStyle\` | \`normal\`, \`italic\` | |
| \`textDecoration\` | \`underline\`, \`line-through\` | |
| \`textTransform\` | \`uppercase\`, \`lowercase\`, \`capitalize\` | |
| \`stroke\`, \`fill\` | colour | Paths only |
| \`strokeWidth\` | 0 to 200 | Paths only; keeps its width as the frame scales |
| \`strokeLinecap\` | \`butt\`, \`round\`, \`square\` | Paths only |
| \`objectFit\` | \`cover\` (default), \`contain\`, \`fill\` | Images |
| \`objectPosition\` | \`[across, down]\`, each 0 to 1 | Images |
| \`filter\` | \`{ blur?, brightness?, contrast?, saturate?, grayscale? }\` | blur 0 to 200 px; brightness, contrast, saturate 0 to 3; grayscale 0 to 1 |
| \`backdropBlur\` | 0 to 200 | px, seen through a translucent fill |
| \`blendMode\` | ${list(BLEND_MODES)} | |`;

const PROPERTIES_DOC = `# Animatable properties

Schema v9 adds direct effect tracks. Use apply_operations with {"op":"applyEffect","target":"product","timelineId":"intro","effect":"circleReveal","centerPct":[50,50],"radiusPx":[0,250],"durationMs":800,"ease":"linear"}. Optional startMs schedules sequential strokes. Available effects include ${list(effectNames)}. Center and radius pairs are only for circles. Omit radiusPx to calculate coverage or spotlight size. Animate maskX and maskY as percentages alongside maskRadius in local px. Choose a single clip shape. Progress tracks use matching endpoint pairs in style.effects under the property name. Polygon vertices and gradient stop positions are percentages. Shadow lengths are px. Inspect json-schema for bounds. Use direct layers and standalone exports without repeats.

A track animates one \`property\` of its \`target\` element through its \`keyframes\` (at least one, times strictly increasing).

${propertyTable}

- Transforms always combine in one order: translate (x, y), rotate, scale.
- Each property of an element is animated by one timeline at most, so two triggers never fight over a value. To animate the same layer on load and on hover, animate a group around it in one timeline and the layer itself in the other.
- \`draw\` and \`shape\` animate paths only. \`along\` needs \`path: { target, orient? }\` naming a path layer with the same parent; it counts as the layer's x and y (and rotate when \`orient\` is true).
- Keyframe: \`{ t, v, ease? }\`: \`t\` whole ms, \`v\` as the property requires, \`ease\` shapes the segment that starts at this key.`;

const EASES = `# Eases

A keyframe's \`ease\` shapes the segment from that key to the next; the last key's ease is unused. Omitted means \`linear\`.

- Presets: \`"linear"\`, \`"easeIn"\`, \`"easeOut"\`, \`"easeInOut"\`.
- Cubic bezier: \`[x1, y1, x2, y2]\`, \`x1\` and \`x2\` from 0 to 1; \`y\` may overshoot (\`[0.34, 1.56, 0.64, 1]\` overshoots and settles).
- Spring: \`{ "type": "spring", "stiffness": 1–1000, "damping": 1–200, "mass": 0.1–20 }\`. The segment follows the spring in real time and lands on the next key when the segment ends; a segment shorter than the spring's settle time cuts the settle short. Bouncy: stiffness 170, damping 10. Smooth: stiffness 120, damping 24.

Choosing: \`easeOut\` (or \`[0.2, 0, 0, 1]\`) for things arriving, \`easeIn\` for things leaving, \`easeInOut\` for moves between two resting places, \`linear\` only for constant motion (spinners, progress, scroll-linked).`;

const STAGGER = `# Stagger

\`stagger: { each, from, by? }\` on a track makes it animate several things in turn with the same keys:

- On a **group** that has children: each child gets the track, child i delayed by \`each\` ms × its distance from the origin child. The group itself doesn't move.
- On a **text**, with \`by\` set to \`"letter"\`, \`"word"\` or \`"line"\`: its letters, words or lines animate in turn. Split text animates only opacity, x, y, scale, rotate and the filters, and every split track on one text splits it the same way.

\`each\` is 1 to 5000 ms; \`from\` is \`"first"\`, \`"last"\` or \`"center"\`. \`shape\` and \`along\` don't stagger, and \`by\` is for text only.`;

const TRIGGERS = `# Triggers

Each timeline has one \`trigger\`: when it plays.

| \`type\` | Fields (defaults) | Plays |
| --- | --- | --- |
| \`load\` | none | Once, together with every load timeline, when the page loads |
| \`hover\` | \`target\` | Forward while the pointer is over the target, reversing when it leaves |
| \`click\` | \`target\`, \`action\`: \`"toggle"\` (default) or \`"restart"\` | Toggles forward and back, or restarts each click |
| \`scroll\` | \`target\`, \`start\` \`[0, 1]\`, \`end\` \`[1, 0]\` | Progress follows the page's scroll between the two points |
| \`view\` | \`target\`, \`inset\` 0–0.45 (0.2), \`once\` (false) | While the target is in the window less \`inset\` top and bottom; reverses when it leaves unless \`once\` |
| \`pin\` | \`length\` 0.5–10 windows (2) | The whole animation sticks to the top of the window for \`length\` windows of scroll, and the timeline plays across them |

A scroll point \`[target, viewport]\` is reached when the point \`target\` of the way down the layer (0 top, 1 bottom) meets the line \`viewport\` of the way down the window. A project pins at most once, and a pinned project has no \`scroll\` or \`view\` timelines. Every \`target\` names an element; a group is the usual target for a card.

Timelines also take \`markers\`: \`[{ id, t, label }]\`, named moments (label 1 to 40 characters) that exports carry as engine labels.`;

const RULES = `# Rules across the file

Beyond each field's type, a project is valid only when:

- every \`parentId\` names a group, and groups don't contain themselves;
- every track and trigger \`target\` names an element;
- each property of an element is animated by one timeline at most, counting the children of staggered tracks and the x, y (and rotate) of \`along\` tracks;
- \`stagger\` is on a group that has children, or on a text with \`by\`; never on \`shape\` or \`along\`;
- \`draw\` and \`shape\` animate paths only, and every \`shape\` key matches the first's commands and point count;
- keyframe times strictly increase, and every value is in its property's range;
- a project has at most one \`pin\` timeline, and then no \`scroll\` or \`view\` timelines.

\`validate_project\` reports every broken rule with the schema's own message and where it is.`;

const frameworks = [...new Set(EXPORT_TARGETS.map((t) => t.framework))];
const stylings = [...new Set(EXPORT_TARGETS.map((t) => t.styling))];
const engines = [...new Set(EXPORT_TARGETS.map((t) => t.engine))];

const EXPORTS = `# Export targets

${EXPORT_TARGETS.length} targets: framework × styling × engine × language, each named \`framework-styling-engine-language\`.

- Frameworks: ${list(frameworks)}
- Styling: ${list(stylings)} (\`modules\` is CSS Modules, for React and Vue only)
- Engines: ${list(engines)} (\`waapi\` is the browser's Web Animations API; \`keyframes\` is plain CSS keyframes)
- Languages: \`js\`, \`ts\`

\`vanilla-css-*-js\` targets are build-free: open \`index.html\` and it runs. The rest are small projects with a package.json and a README. An export lists \`issues\` when the engine can't play something exactly, \`install\` (runtime packages to add to an existing app) and \`leftOut\` (hidden layers it skipped).

Check validate_project with target and optional noScript first. Read \`analysis.decision\`, \`analysis.issues\`, \`analysis.requiresScript\` and \`analysis.omittedIds\`. A block prevents delivery. For review, explain the differences and obtain approval before passing reviewToken as acceptReview to export_project. Use the same target, \`images\` setting and constraints.

For visual evidence call get_project with includeRevision, then render_scene with version 1, projectId, revision, source (reference or artifact), mode (frame, sheet or preview), optional timesMs, widths and reduced. Requires operator-enabled local Chromium. Only artifact compares generated load-only Vanilla CSS Web Animations JavaScript. Import report.json into Frames in the editor. Reference previews do not verify delivery. Keep inspect_export for binding measurements.

Every target: ${EXPORT_TARGETS.map((t) => `\`${targetId(t)}\``).join(", ")}.`;

export const GUIDANCE = `# Making good animation with ${BRAND.name}

## Sequence authoring
Use apply_operations with { "op":"composeSequence", "version":1, "timelineId":"intro", "items":[{"id":"title","trackIds":["title-y"],"atMs":0},{"id":"panel","trackIds":["panel-x"],"after":{"id":"title","progress":0.7}},{"id":"cta","trackIds":["cta-opacity"],"previous":true,"offsetMs":-100}] }. Use actual track IDs. Rows can instead hold nested items or label:true. IDs are unique. Choose one start rule per row (atMs, markerId, previous:true, after with sibling id and progress from 0 to 1). Optional signed offsetMs, speed or durationMs, reverse, name and inclusive rangeMs key pair. A group uses local milliseconds. Preview sequences for resolved placements and sourceMap, then commit the same operations with the reviewed digest. Use playback only for the entire load timeline. No live links, cross-trigger anchors, per-clip loops, reverse springs or outside-in stagger. Limits are 8 levels, 256 items and 20000 expanded keys.


Workflow:

1. Read the reference (\`get_reference\`), and open a tour sample close to what you're making (\`list_samples\`, \`get_sample\`) to copy its patterns.
2. \`create_project\` with the artboard the animation will live in, then add elements bottom-first. Group the parts of a card so it can move, fade and be hovered as one.
3. Add timelines and tracks, then \`validate_project\`. Fix every issue it reports, using its message and location, before going on.
4. \`save_project_file\` so it opens in the editor, and \`export_project\` to the stack it's for.

Motion design:

- **Purpose first.** Every move should explain something: where a thing came from, what's important, what changed, or that the page heard a click. Leave still what doesn't need to move.
- **Short durations.** UI feedback (hover, press): 120–250 ms. Elements entering: 300–600 ms. Big, page-sized moves: 600–1000 ms. Anything longer feels slow unless it's scroll-linked.
- **Small distances.** Entrances travel 16–60 px, not across the artboard. Scale from 0.9–0.96, not 0. Fade and move together: opacity alone looks flat, movement alone looks abrupt.
- **Ease out to arrive, ease in to leave.** Use \`easeOut\` or a curve like \`[0.2, 0, 0, 1]\` for entrances, \`easeIn\` for exits, \`easeInOut\` between two rests, and a spring (stiffness 150–250, damping 14–24) for something tactile. Keep \`linear\` for loops, progress and scroll.
- **Sequence, don't swarm.** Bring things in in reading order: heading, then supporting text, then actions. Overlap neighbours by starting each 60–120 ms after the last; use \`stagger\` (\`each\` 40–120 ms) on a group of similar items or on text \`by: "word"\` rather than many hand-offset tracks.
- **One hero.** One element gets the biggest move; the rest support it with smaller, quicker ones.
- **Hover and click are reversible.** A hover timeline plays back when the pointer leaves, so animate the change (lift 4–8 px, scale 1.02–1.05, brighten) in 150–250 ms and let it reverse.
- **Scroll is a progress bar.** Scroll timelines map scroll to time, so use \`linear\` or gentle eases and moves that make sense half-way. Use \`view\` for "play when seen" and \`once: true\` for one-off reveals.
- **Respect the layout.** Animate \`x\`, \`y\`, \`scale\`, \`rotate\` and \`opacity\` (cheap, smooth everywhere) before filters; animate from an offset back to the frame, so the resting layout is the frame you designed.
- **Name things.** Kebab-case ids that say what a thing is (\`hero-title\`, \`cta-button\`), and track ids \`<element>-<property>\`. Exports use them.
- **Accessibility.** Exports honour reduced motion; still, avoid flashing (no more than three flashes a second) and large, fast rotations.

## What cannot be combined
- **Depth is project-wide.** setDepth is checked against every track in the project and accepts only direct x, y, rotate, opacity, linear positive scale and backgroundColor tracks. Mask, gradient, draw, blur, contrast, polygon and shadow effects, eased scale, and group opacity are rejected, so a piece that uses recipes or effects cannot also have depth. Build the 3D scene in its own project.
- **A native behavior owns its layer.** Only an independent opacity track can share a layer that has a behavior, and a hover or click timeline cannot target it. Media export refuses a project with a behavior, a trigger timeline or depth: remove them on a copy first.
- **Effects need the right layer.** liftShadow (shadowMix) cannot target a group; use a solid child such as the card's background rect. gradientText needs a text layer; strokeDraw needs a path.
- **Draw is exact at scale 1.** A path with a draw track should have its viewBox match its frame size ([0, 0, width, height]); a stretched viewBox draws in broken segments, and the export analysis says so.
- **Each timeline is separate.** applyRecipe, directMotion and bakeSimulation each add a timeline of their own, and composeSequence and scaleTime act on a single timeline. Place them with absolute atMs per timeline.
- **Simulations hold their last pose.** Pass fadeOutMs on bakeSimulation, or add opacity tracks, if the layers should disappear.
- **Media budget.** Width × height × frames must stay within 150 million pixels, and the aspect ratio should match the project's.
- **Large projects.** get_project with summary returns an outline, apply_operations (key changes and sequence source maps) and render_scene accept detail summary, and render_scene always saves the full report.json.

Worked examples, the feature tour (every layer labelled with the setting that makes it):

- \`tour-properties\`: every animatable property, one card each.
- \`tour-easing\`: the same move with each preset, a custom curve and two springs.
- \`tour-stagger\`: groups staggered from first, last and centre; text split by letter, word and line.
- \`tour-triggers\`: hover, click (toggle, restart), in view (every time, once) and scroll.
- \`tour-paths\`: drawing a path, morphing a shape, following a path and turning with it.
- \`tour-styles\`: every style group: gradients, borders, shadows, text, images, filters, blend modes.

The samples (\`hero-entrance\`, \`product-card\`, \`loading-dots\`, \`event-ticket\`, \`pricing-card\`, \`scroll-story\`, \`shape-shift\`) are finished pieces to learn composition and timing from.`;

/** The reference by topic. */
export const REFERENCE = {
  direction:
    "Use plan_direction with projectId, baseRevision and a version 1 brief. Set roles to visible static layer IDs. Missing IDs create text placeholders. Style and role order drive the motion. Intent is a review note. Optional capture writes local reference and binding reports. Review the candidate preview via apply_operations, compare candidateDigest, then retry the same operations with dryRun false and a fresh requestId. Save separately.",
  overview: OVERVIEW,
  elements: ELEMENTS,
  styles: STYLES,
  properties: PROPERTIES_DOC,
  eases: EASES,
  stagger: STAGGER,
  triggers: TRIGGERS,
  rules: RULES,
  exports: EXPORTS,
  guidance: GUIDANCE,
} as const;

export type ReferenceTopic = keyof typeof REFERENCE;
export const REFERENCE_TOPICS = Object.keys(REFERENCE) as [ReferenceTopic, ...ReferenceTopic[]];

/** Every topic but the guidance, in order: the whole schema summary. */
export const SCHEMA_SUMMARY = REFERENCE_TOPICS.filter((topic) => topic !== "guidance")
  .map((topic) => REFERENCE[topic])
  .join("\n\n");

/**
 * The project schema as JSON Schema, in its input form (defaults may be left out). It can't
 * express the cross-file rules (ids that must exist, one timeline per property); validate_project
 * checks those.
 */
export function projectJsonSchema(): unknown {
  return z.toJSONSchema(ProjectSchema, { io: "input", unrepresentable: "any" });
}
