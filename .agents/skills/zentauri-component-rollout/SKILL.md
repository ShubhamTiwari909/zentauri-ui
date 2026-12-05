---
name: zentauri-component-rollout
description: Add a public Zentauri UI component end to end or complete its rollout across the package, preview, catalog, Tokens page, site search, and CLI. Use in the zentauri-ui monorepo when a component needs to be usable and discoverable across these surfaces.
---

# Zentauri UI component rollout

Use repository-relative paths below. Read the root `AGENTS.md` and the closest existing component before editing. Number Field is a reference for a standalone control, Sidebar for a compound layout, and Permission System for a package-only entry. Use the same canonical slug in the build, preview route, catalog, token reference, and CLI.

## Package and generated metadata

- Add the token strings to `packages/components/src/design-system/<slug>.ts` and export them from its `index.ts`. Follow the existing `--zui-*` fallback and paired dark-mode conventions. Keep the requested appearances, sizes, and states in the token and CVA layers.
- Follow the `src/ui/<slug>/` pattern for CVA variants, public props in `types.ts`, the base implementation, and the static entry. Keep optional motion code in `animated/`. Export the component and its public prop types from the entry and cover the component's distinctive behavior.
- Register the slug in `uiComponentNames` in `packages/components/tsup.config.ts` and in `uiAnimatedComponentNames` when an animated entry ships. The build lists drive the vendoring registry. Keep one public props type per meaningful component or subcomponent so the props generator can document it.
- Run `generate:registry` and `generate:props` in the component package. Run `generate:surface` when the build entry lists change. Run `update:test-health` when package test totals change. Review and include the generated diffs.

## Preview and discovery

| Surface                   | Where to make or verify the change                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Preview route             | Add `apps/component-library/app/preview/components/<slug>/page.tsx`, the matching SEO JSON under `content/seo/preview/components/`, and its registration in `lib/preview-seo-registry.ts`. Read the relevant local Next.js guide before editing.                                                                                                                                                                         |
| Live demo and usage       | Build the page in `components/preview/<slug>/`. Pair at least one functioning demo with a copyable usage example through `PreviewCodeShowcase`, or use `CodeHighlight` for a standalone usage snippet. Use the public package import and verify that the snippet shows the behavior demonstrated. Include `PreviewApiSection` and `PreviewSeoDoc`.                                                                       |
| Sidebar and catalog       | Add the route to the appropriate group in `components/sidebar/sidebar-data.ts` and add its card to `components/introduction/data.ts`. Match the title and route across both.                                                                                                                                                                                                                                             |
| Site search               | The index in `lib/site-search-entries.ts` reads the sidebar. Check the result by name and slug. Add `navKeywords` when another task or alias should find it.                                                                                                                                                                                                                                                             |
| Tokens                    | Register the reference in `components/css-variables/reference-data.ts`. For component-owned variables, reuse `referenceFromDesignSystem` and register the component in `packages/components/src/lib/facade.ts`. For a composed control, follow the owning primitive's reference pattern. Verify that the Tokens index link lands on the component's CSS variable heading and shows the light defaults and dark examples. |
| Homepage install commands | The npm, pnpm, and Yarn component commands in `lib/home-install-commands.ts` use the generated registry. Verify the command list includes the slug and that it can vendor the source.                                                                                                                                                                                                                                    |
| CLI search and info       | Add task phrases, a short description, and a usage snippet through `packages/components/cli/catalog-search-examples.mjs` or `cli/search-examples.mjs`. Verify the task resolves to the component and `info --json` returns the public import, example, and nonempty props for the component and its intended subcomponents.                                                                                              |

In the table, paths beginning with `components/`, `content/`, and `lib/` are relative to `apps/component-library/` unless prefixed with a different workspace.

For package-only entries, use the public package import and confirm that `info --json` returns `addCommand: null`. For composition recipes, follow Filter Bar's preview and recipe manifest workflow.

## Verify the rollout

Use the existing focused package and docs tests. The catalog, site search, homepage install list, and API rollout tests cover registration. Open the preview in a browser, use the demo, switch to Show code, and copy the snippet. Check the sidebar, catalog card, and Tokens link against the same route.

Substitute your slug and a realistic task in these commands:

```sh
node packages/components/cli/index.mjs search "describe the task" --json
node packages/components/cli/index.mjs info component-slug --json
pnpm --filter @zentauri-ui/zentauri-components check:props
```

Try vendoring in a temporary consumer project for an addable component, including any dependencies the command copies. Review the final diff and follow the user's requested PR and merge workflow.
