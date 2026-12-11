# Contributing to Motion Studio

Thank you for helping. This guide covers setting up the repository, how the code is organised, the rules every change follows, and what a pull request needs.

Please read the [code of conduct](CODE_OF_CONDUCT.md) first. To report a security problem, follow the [security policy](SECURITY.md) instead of opening an issue.

## Ways to help

- **Report a bug** with the bug report form. A `.motionstudio.json` file that shows the problem helps most: **Save** in the editor downloads one. Remove anything private first, including embedded images.
- **Suggest a feature** with the feature request form. Say what you're trying to animate or export, not only the control you'd like.
- **Improve the docs** in `apps/docs`. Every guide is a Markdown file.
- **Fix or build something.** For anything larger than a small fix, open an issue first, so we can agree on the approach before you spend time on it.

## Set up

From the Zentauri workspace root, use Node 24 and pnpm 9.

```bash
pnpm install
pnpm dev:studio
```

The editor runs at http://localhost:5173. The docs site runs with `pnpm --filter @motion-studio/docs dev`, at http://localhost:4321.

The end-to-end tests need Playwright's Chromium once:

```bash
pnpm --filter @motion-studio/e2e exec playwright install --no-shell chromium
```

## The repository

| Folder               | What it holds                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------- |
| `packages/core`      | npm package: the project schema, migrations, easing, the sampler and the reference player |
| `packages/engines`   | npm package: the GSAP and Motion players, capability flags, and parity tests              |
| `packages/exporters` | npm package: code generation for the 96 export targets, and their committed snapshots     |
| `packages/fixtures`  | The sample projects and the feature tour, shared by the editor and the tests              |
| `packages/mcp`       | The MCP server that lets AI clients create, validate, save and export projects            |
| `apps/editor`        | The editor: React, Vite, Tailwind v4 and Zustand                                          |
| `apps/docs`          | The docs site: Astro and Starlight                                                        |
| `tests/e2e`          | Playwright tests for the editor, the offline app and every export target                  |
| `tests/packages`     | The npm packages tested as users install them, and their API reports                      |
| `examples`           | Ordinary sites that use exported animations, kept in step with the exports                |
| `docs/adr`           | Decision records                                                                          |

[`PRODUCT.md`](PRODUCT.md) says who the product is for, and [`DESIGN.md`](DESIGN.md) is the editor's design system. The decision records in [`docs/adr`](docs/adr) explain why the code is the way it is; read the ones for the area you're changing.

## Principles

Every change follows the product's principles (from `PRODUCT.md`):

1. **Schema first.** Every editor action writes to the project document. Nothing in the editor talks to an engine directly.
2. **Never silently wrong.** If an engine or a target can't express a feature exactly, the editor says so before export. It never generates code that quietly differs from the preview.
3. **The generated code is the product.** Exports are readable and idiomatic, clean up after themselves, and run without Motion Studio.
4. **Local-first.** Creating, previewing, saving and exporting work with no server and no network requests.
5. **Prove before widening.** New engines, targets and features land with parity and end-to-end tests.

And a few rules that follow from them:

- **The schema changes only with a migration.** Bump `SCHEMA_VERSION` in `packages/core/src/schema.ts` only together with a function in `MIGRATIONS` (`packages/core/src/migrate.ts`), so older files keep opening. Update the [project file reference](apps/docs/src/content/docs/reference/project-file.md) too.
- **Engines match the reference.** The reference player defines the correct value of every property at every moment. A change to how something plays needs the GSAP and Motion parity tests to pass against it.
- **The product name lives in one place.** "Motion Studio" is a working name, kept in `BRAND` in `packages/core/src/brand.ts`. Use the constant; don't type the name.
- **Accessible by default.** Editor controls work from the keyboard, and the editor's own motion respects reduced-motion settings. Exports honour reduced motion, and a clickable layer is exported as a button that takes keyboard focus and responds to Enter and Space.

## Making common changes

**An editor feature.** State changes go through the document store as recipes, so they can be undone. Follow `DESIGN.md` for the look, and add or update a spec in `tests/e2e/specs` that uses the feature the way a person would, by role and label.

**Exported code.** The exporters' output is committed as snapshots in `packages/exporters/src/__snapshots__`. After changing an exporter, update them and read the diff as carefully as the code:

```bash
pnpm --filter @motion-studio/exporters exec vitest run -u
```

The end-to-end suite then builds every target from those snapshots and runs it in Chromium. Each must finish at the reference end state and render with the same styles as the plain CSS export.

The sites in `examples/` hold copies of exports. When a change touches those exports, the example tests fail until you copy them again and review the result:

```bash
node products/motion-studio/examples/sync.mjs
```

**A new export target.** Frameworks, stylings and engines are adapters in `packages/exporters/src/targets/` ([ADR 0020](docs/adr/0020-target-adapters-and-test-scaling.md)). A new one is an adapter file and an entry in the registry (`targets/index.ts`), which won't compile until every framework, styling and engine has one. Ask an adapter for what differs; a unit test fails if code outside `targets/` checks which framework, styling or engine it's building. A new engine also needs an `InteractionRuntime` and parity tests in jsdom and in Chromium.

**A new animatable property or trigger.** Expect to touch every layer: the schema and the sampler in `core`, both engines' plans and players, the exporters, a sample or parity fixture that uses it, and the docs. Recent decision records ([ADR 0009](docs/adr/0009-paths-scroll-and-presets.md), [ADR 0010](docs/adr/0010-try-mode-pinning-and-morphing.md)) show what that looks like.

**The npm packages.** `core`, `engines` and `exporters` are private workspace packages. The packed-package tests install their tarballs into a temporary npm project and compare their public APIs with the reports in `tests/packages/api/*.d.ts`. Review changes to these reports before committing them.

```bash
pnpm exec turbo run test:packages --filter=@motion-studio/package-tests
```

**The MCP server.** `packages/mcp` wraps `core`, `fixtures` and `exporters` as MCP tools, resources and prompts ([ADR 0025](docs/adr/0025-mcp-server.md)). Its reference text (`src/reference.ts`) generates the property, blend-mode, font and export-target lists from the packages, but the prose is written by hand: when the schema gains a field, property or trigger, update it with the [project file reference](apps/docs/src/content/docs/reference/project-file.md). Tool errors and validation messages go to a model that will act on them, so keep the schema's messages verbatim and say what exists when a lookup fails. Its end-to-end test builds the server and drives it over stdio; to try it by hand, build it and point a client at it:

```bash
pnpm --filter @motion-studio/mcp build && claude mcp add motion-studio -- node "$PWD/products/motion-studio/packages/mcp/dist/cli.js"
```

**The docs.** Guides and references are in `apps/docs/src/content/docs`. Decision records are copied in from `docs/adr` at build time, so edit them there. The docs build fails on a broken internal link.

## Decision records

Write a decision record in `docs/adr` when a change sets a rule others will need to follow, or chooses between real alternatives: a schema change, a new export target, a new dependency, a change to how engines are checked. Copy the shape of a recent record: status, date, the code it covers, context, a table of decisions, and consequences. Number it after the last one and add it to the list in the README.

## Checks

Run the workspace checks from the Zentauri root.

```bash
pnpm --filter motion-studio format:studio:check
pnpm exec turbo run lint check-types test build --filter='@motion-studio/*'
pnpm exec turbo run test:browser test:packages test:e2e --filter='@motion-studio/*'
```

The first end-to-end run builds every export target of every sample. Later runs rebuild only targets whose files changed. Set `E2E_MATRIX=pairwise` for a smaller set that still covers every pair of export choices. The browser and browser parity suites require Playwright's Chromium. To run part of a suite:

```bash
pnpm --filter @motion-studio/core exec vitest run src/schema.test.ts
pnpm --filter @motion-studio/e2e exec playwright test specs/timeline.spec.ts
```

## Pull requests

- **One change per pull request,** with a title in the style of the history: `feat: …`, `fix: …`, `docs: …`, `style: …`, `chore: …`.
- **Tests with the change.** A fix comes with a test that fails without it.
- **Docs with the change.** Update the guides, the project file reference or a decision record when behaviour changes.
- **Screenshots for visible changes** to the editor, and the snapshot diff explained for changes to exported code.
- **CI passes** before review.

## Licence

The project's licence is proposed as MIT and isn't final yet (see the README). Until it is, please don't submit code you can't license under MIT, and don't copy code from projects with other licences. GSAP is used under its own licence.
