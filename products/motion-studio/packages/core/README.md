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
