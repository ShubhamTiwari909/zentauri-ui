# @motion-studio/core

The Motion Studio project format and everything that reads it, with no DOM and no animation library: the schema, validation and migrations, easing and springs, sampling, and the reference player that the editor previews with and every engine is tested against.

```sh
npm install @motion-studio/core
```

```js
import { loadProject, sampleProject } from "@motion-studio/core";

// Older schema versions are migrated; anything invalid is reported, never thrown.
const result = loadProject(JSON.parse(text));
if (!result.ok) throw result.error;

// Every animated value at 400 ms: element id → { x, y, opacity, … }.
const frame = sampleProject(result.project, 400);
```

| Area       | Main exports                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------- |
| Schema     | `ProjectSchema`, `SCHEMA_VERSION`, `loadProject`, `ProjectLoadError`, the `Project` types     |
| Properties | `PROPERTIES`, `ANIMATABLE_PROPERTIES`, `TRANSFORM_ORDER`                                      |
| Easing     | `resolveEase`, `cubicBezier`, `PRESET_CURVES`, `springEasing`, `springPosition`               |
| Sampling   | `sampleProject`, `sampleTrack`, `projectDuration`, `playbackDuration`, `expandStagger`        |
| Playback   | `createReferencePlayer` and the `AnimationPlayer` contract that every engine's player follows |
| Styles     | `staticCss`, `filterCss`: the static CSS of a layer, shared by the canvas and every export    |

`loadProject` reads every schema version up to its own, so files saved by older editors keep opening. A file from a newer editor is reported as too new.

ESM only, with types included. The documentation's Packages guide covers all three packages, and its Project file reference covers the schema.

## Plan animation edits

`planOperations(project, operations)` applies a batch to a copy of a validated Project. Check `ok` before using the candidate. Success returns project, changes and warnings. Failure returns issues. Use `OperationSchema` for supported command shapes and `canonicalJson` when calculating a digest of the normalized result. Key paths use the key's original time within each operation. Subsequent operations address the updated draft.

A trusted caller can supply a third argument, a read-only map from additional operation names to handlers. Each handler validates its own record, updates the draft, records changes and returns an issue on failure. Built-in operation names cannot be overridden. The entire draft passes through ProjectSchema before it can be committed. Never load executable handlers from a project or pack.

### Compose a sequence

`compileSequence(project, spec)` validates a sequence, schedules siblings in dependency order and returns an isolated candidate. On success, `sequence` reports the timeline duration, resolved placements, affected track IDs and a source map with matching arrays of original and resulting key times. Reversed output times follow source order. Use `planOperations(project, [{ op: "composeSequence", ...spec }])` to include it in a batch. Each entry in `sequences` describes the state immediately after that operation.

```js
const spec = {
  version: 1,
  timelineId: "intro",
  items: [
    { id: "title", trackIds: ["title-y"], atMs: 0 },
    { id: "panel", trackIds: ["panel-x"], after: { id: "title", progress: 0.7 } },
    { id: "cta", trackIds: ["cta-opacity"], previous: true, offsetMs: -100 },
  ],
};
```

The three-action fixture in `packages/fixtures/src/choreography` resolves to 0–1000, 700–1500 and 1400–1700 ms. A row has a unique ID and one of `trackIds`, nested `items` or `label: true` for a zero-length cue. Select each track once within a timeline. Optionally use `rangeMs: [firstKey, lastKey]` to move an inclusive range of existing keys. Clips use their earliest and latest staggered child times. The first child delay must leave room for nonnegative source keys.

Choose one of `atMs` (default zero), `markerId`, `previous: true` or `after: { id, progress }` (default progress 1). Offsets are signed integer milliseconds. A group starts its own local clock at zero, including initial whitespace, and stretches once using `speed` or `durationMs`. Use `reverse: true` for mirrored segments. Anchors refer to siblings. Marker values are read once as local milliseconds. Nest up to eight levels, with 256 total items and 20,000 expanded keys. The outer SequenceSchema checks the request envelope. The compiler validates each level as it descends.

Only a complete load timeline may supply `playback`. The compiler rejects collisions, negative key times, locked layers, cycles, unsupported spring reversal, centered stagger reversal with more than two children and rates requiring fractional stagger steps. These effects cannot be represented exactly with the chosen v8 tracks. Existing delivery restrictions still apply. No expressions, live links, per-clip repeats or cross-timeline anchors are stored.
