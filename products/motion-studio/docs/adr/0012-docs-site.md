# ADR 0012: The docs site

- **Status:** Accepted (Phase 8, v1.0)
- **Date:** 2026-12-08
- **Code:**
  - `apps/docs/astro.config.mjs`, `apps/docs/src/content/docs/`, `apps/docs/src/styles/theme.css`
  - `apps/docs/scripts/sync-decisions.mjs`, `apps/docs/scripts/check-links.mjs`

## Context

Until now the only documentation was the README and these decision records. v1.0 needs guides for people using the editor, a reference for the project file that other tools can rely on, and the decision records in one readable place.

## Decisions

| Topic            | Rule                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Starlight        | The site is an Astro app with Starlight, in `apps/docs`. Astro is already in the workspace for the Astro exports, and Starlight brings navigation, search (Pagefind), dark and light modes and accessible defaults without custom UI.                                                                                                                                        |
| Content          | Getting started, eight guides (the editor, the timeline, triggers, SVG paths, presets, Try mode, exporting, working offline) and two references (the project file and keyboard shortcuts). Every claim was checked against the code: the schema, the exporters' snapshots, the engines and the editor. The project file reference's example is validated with `loadProject`. |
| Decision records | The records stay in `docs/adr`, next to the code. Before each dev or build run, `sync-decisions.mjs` copies them into the site's Decisions section, turning each `# ADR 0000: Title` heading into the page title. The copies are generated and ignored by git, so there is one source.                                                                                       |
| Links            | `check-links.mjs` runs after every build and fails it when a link between the site's pages, or an anchor one points to, doesn't resolve. That includes links into the copied decision records.                                                                                                                                                                               |
| Look             | The editor's Nordlys palette: Polar Night ground, Frost White text and the Aurora Green accent in dark mode, which matches the editor. Light mode keeps the same hues with a deeper green so links read on white. Archivo and JetBrains Mono, as in the editor.                                                                                                              |
| Brand            | The site title comes from `BRAND` in `packages/core/src/brand.ts`, like the editor's.                                                                                                                                                                                                                                                                                        |
| Hosting          | Not decided yet. `astro build` writes a static site to `apps/docs/dist`, which any static host can serve. The site has no `site` URL yet, so no sitemap is generated.                                                                                                                                                                                                        |

## Consequences

- `pnpm build` builds the docs with everything else, and a broken internal link fails the build.
- Guides that describe the editor need updating when the editor changes. The screenshots in `apps/docs/src/assets` were taken from the editor at this commit.
- Not yet: a hosting target and URL, a sitemap, and API reference for the packages, which waits for them to be published.
