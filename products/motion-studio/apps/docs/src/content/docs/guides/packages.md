---
title: Using the packages
description: Validate, play and export Motion Studio projects from your own code with the npm packages.
---

The editor is built on three packages that you can use from your own code: to export projects in a build script, check project files, or play a project on your own page.

:::note[Not on npm yet]
The packages are built and tested, and will be published once the product's name is settled. Until then, build them from the repository with `pnpm exec turbo run build --filter='@motion-studio/*'`.
:::

| Package                    | What it does                                                                                                                 | Runs in           |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| `@motion-studio/core`      | Reads, validates and migrates project files, and samples any value at any time with the reference player.                    | Anywhere          |
| `@motion-studio/engines`   | Plays a project on your DOM nodes with GSAP, Motion or the Web Animations API, and says what each engine can't play exactly. | The browser       |
| `@motion-studio/exporters` | Turns a project into code that runs as it is, for any of the 96 export targets, and formats and zips the files.              | Node and browsers |

## Install

```bash
npm install @motion-studio/exporters
```

`exporters` brings `core` and `engines` with it. GSAP and Motion are peer dependencies of `engines`, so your app and the packages share one copy of each. npm and pnpm install them for you; with Yarn, add `gsap` and `motion` yourself.

The packages are ES modules with type declarations, for Node 20.19 and later and any current bundler. They are tested with TypeScript 6 and 7, under both Node and bundler module resolution.

## Export from a script

This turns a saved project into a React app, as **Export** does in the editor:

```js
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { loadProject } from "@motion-studio/core";
import { exportProject, formatBundle } from "@motion-studio/exporters";

const file = JSON.parse(await readFile("hero.motionstudio.json", "utf8"));
const result = loadProject(file);
if (!result.ok) throw result.error;

const bundle = await formatBundle(
  exportProject(result.project, {
    framework: "react",
    styling: "tailwind",
    engine: "motion",
    language: "ts",
  }),
);
for (const issue of bundle.issues) console.warn(issue.message);

for (const { path, contents } of bundle.files) {
  const target = join("export", bundle.name, path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, contents);
}
```

- `loadProject` never throws. Files from older versions of the editor are migrated. A file from a newer version is reported as too new, and an invalid one comes back as a `ProjectLoadError` listing what doesn't match the schema.
- `EXPORT_TARGETS` lists all 96 combinations, and `targetId` names one, such as `react-tailwind-motion-ts`.
- `bundle.issues` lists anything the chosen engine plays differently from the preview. It's empty when the export matches.
- `zipBundle(bundle)` returns the files as one ZIP, as the editor downloads them.

## Play a project on your page

The players animate elements you already have: an export's markup, or your own. Give each layer's id an element:

```js
import { loadProject } from "@motion-studio/core";
import { createGsapPlayer } from "@motion-studio/engines";

const stage = document.querySelector("[data-ms-stage]");
const player = createGsapPlayer({
  project,
  resolveTarget: (id) => stage.querySelector(`[data-ms-id="${id}"]`),
});
player.play();
```

`createMotionPlayer` takes the same options. Both follow the same contract as the editor's preview: `play`, `pause`, `seek(ms)`, `setSpeed`, `setLoop`, `subscribe` and `destroy`, which removes every style the player wrote. Pass `timelineId` to play a hover, click, scroll or in-view timeline on its own.

`checkCompatibility(project, GSAP_ENGINE)` (or `MOTION_ENGINE`) lists the features an engine approximates or can't play, before you choose one.

## Sample values without a DOM

`sampleProject(project, ms)` returns every animated value at a moment, keyed by layer id. It's the reference that both engines are tested against, so it suits tests, server rendering and drawing frames yourself:

```js
import { sampleProject } from "@motion-studio/core";

const frame = sampleProject(project, 400);
frame.get("headline"); // the headline's values at 400 ms, such as { opacity, y }
```

## Versions

- The three packages share one version number and are released together. Use the same version of each.
- They follow semantic versioning. Every export and type in the published declarations is public API: removing or changing one is a major release. New features, new optional project fields and new schema versions are minor releases.
- `core` reads every schema version up to its own. A project saved by a newer editor needs a newer `core`.
- Each package's `CHANGELOG.md` lists what changed in each version.
