# ADR 0011: The offline app

- **Status:** Accepted (Phase 8, v1.0)
- **Date:** 2026-12-08
- **Code:**
  - `apps/editor/offline/plugin.ts`, `apps/editor/offline/service-worker.js`
  - `apps/editor/src/lib/offline.ts`, `apps/editor/src/components/TopBar.tsx`
  - `apps/editor/public/` (icons), `tests/e2e/specs/offline-app.spec.ts`

## Context

The editor already needs no server: the offline e2e test blocks every outside request while it creates, previews, saves and exports. But it still has to be loaded from the network each time it opens. For v1.0 it should open with no network once it has loaded, install as an app, and move to a new version without losing work.

## Decisions

| Topic              | Rule                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No PWA library     | A small Vite plugin of our own, not a PWA plugin. The editor needs only part of what Workbox offers: every file of one build cached up front, served cache first. Writing it ourselves keeps the worker to about 70 lines, adds no dependency that has to follow Vite's majors, and keeps the caching rules readable in one file.                                      |
| What's cached      | Every file the build writes except source maps and the worker itself: the page, scripts, styles, fonts, icons and the manifest, including the formatter chunks that exports load on demand. That is 25 files and about 3.2 MB today, mostly Prettier's TypeScript plugin.                                                                                              |
| Versions           | The build hashes the names and contents of those files into the worker as its version, and each version has its own cache. Any change to the build changes the worker's bytes, so browsers see an update. Activating a version deletes the older caches.                                                                                                               |
| Serving            | Cache first for same-origin GET requests, and every navigation gets the cached page. Matching ignores `Vary`, because a server's `Vary: Origin` would otherwise miss module scripts, which send an Origin header. Install fetches with `cache: "reload"`, so the HTTP cache can't give a new version an old file.                                                      |
| Updates            | A new version installs in the background and waits. The editor checks for one when its tab comes back into view and hourly. The top bar then shows "A new version is ready · Reload". Reload writes any autosave still pending, waits for it, tells the waiting worker to take over, and reloads when it does.                                                         |
| Production only    | The plugin runs in builds and the editor registers the worker only in production, so the dev server never serves cached files. If registration fails, the editor still runs; it just needs the network to open next time.                                                                                                                                              |
| Manifest and icons | The manifest takes the name from `BRAND`, opens standalone, and uses Polar Night for its background and theme colours. The icon is the timeline's own mark: a Frost White ease curve between an Aurora Green key outline and a filled key. PNGs are rendered from the SVGs at 192 and 512 px, with a full-bleed maskable 512 px version and a 180 px Apple touch icon. |
| Page colours       | `index.html` now says `color-scheme: dark` with a Polar Night theme colour. It had kept the light values from before the Nordlys theme.                                                                                                                                                                                                                                |

## Consequences

- Once the editor has loaded, it opens, edits, previews in every engine and exports with the network off.
- The e2e suite runs a second web server: the production build on port 4173. Its tests check the manifest and icons, working offline after a reload, and the update flow. That flow stands in a new version by rewriting the built worker's version, then checks that the edit made before the reload is still there and that only the new cache remains.
- The editor's typecheck covers three projects: the app (DOM), the Vite config and plugin (Node), and the service worker (WebWorker, checked as JavaScript).
- Not yet: opening `.motionstudio.json` files from the operating system (file handlers), an in-app install button, and a notice the first time the editor is ready to work offline.
