---
title: Working offline
description: Where projects are kept, and how a production build opens with no network.
---

Motion Studio has no backend. Creating, previewing, saving and exporting make no network requests, and the end-to-end tests check that with every outside request blocked.

## What's kept where

- **Autosave and the project library** live in your browser's IndexedDB on this device. Changes are saved a moment after you make them, and again when you leave the page.
- **Files** are yours: **Save** downloads a `.motionstudio.json` file and **Open** loads one. Images are embedded in the file, so it is complete on its own.

Clearing your browser's site data removes the library. Save to a file to keep a project safe.

## Offline and installable

A production build of the editor works offline once it has loaded:

```bash
pnpm build
pnpm --filter @motion-studio/editor preview
```

The first visit caches every file of that build. After that the editor opens, edits, previews in every engine and exports with no network, and your browser can install it as an app. The development server (`pnpm dev`) doesn't cache anything, so it always serves your latest code.

## Updates

When a new version is deployed, the editor downloads it in the background: when you come back to its tab, and hourly while it stays open. The top bar then shows **A new version is ready**. **Reload** saves any change still waiting, switches to the new version and reloads. Until you choose to, the editor keeps running the version you opened, so a session never mixes the two.

How the offline app works is recorded in [ADR 0011](../../decisions/0011-offline-app/).
