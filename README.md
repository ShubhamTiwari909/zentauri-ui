# Zentauri UI

[![npm version](https://img.shields.io/npm/v/@zentauri-ui/zentauri-components)](https://www.npmjs.com/package/@zentauri-ui/zentauri-components)
[![npm downloads](https://img.shields.io/npm/dm/@zentauri-ui/zentauri-components)](https://www.npmjs.com/package/@zentauri-ui/zentauri-components)

Zentauri UI is a **pnpm + Turborepo** monorepo for a **React component library** and its **Next.js documentation / preview site**. The publishable UI kit lives in `packages/components` as **`@zentauri-ui/zentauri-components`**. The interactive catalog (demos, props guidance, code snippets) lives in **`apps/component-library`**.

[Browse components](https://zentauri-ui.vercel.app/preview/components) · [Install Zentauri UI](https://zentauri-ui.vercel.app/preview/installation) · [Try Motion Lab](https://zentauri-ui.vercel.app/#motion-lab)

| Workflow | Zentauri UI                                                            | shadcn/ui                                                  | daisyUI                                                    |
| -------- | ---------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| Add UI   | Install the React package or vendor individual components with the CLI | Copy component source from a registry with the CLI         | Install a Tailwind plugin and use semantic CSS classes     |
| Theme    | Override component and appearance CSS variables                        | Customize semantic theme tokens in your app                | Configure plugin themes                                    |
| Explore  | React components, hooks, charts, and Motion Lab effects                | React components, charts, blocks, and community registries | CSS components and themes for framework-independent markup |

[Zentauri UI installation](https://zentauri-ui.vercel.app/preview/installation) · [shadcn/ui documentation](https://ui.shadcn.com/docs) · [daisyUI documentation](https://daisyui.com/docs/v5/)

## Documentation for AI coding agents

Use [llms.txt](https://zentauri-ui.vercel.app/llms.txt) to find component Markdown by category, or fetch a specific page such as the [Button reference](https://zentauri-ui.vercel.app/preview/components/button.md). The [complete component reference](https://zentauri-ui.vercel.app/llms-full.txt) includes examples and prop tables. The [CLI registry](https://zentauri-ui.vercel.app/registry.json) lists addable entries and dependencies.

The CLI can search by task, show an entry's import paths and props, and copy supported component source into your project.

```sh
pnpm dlx @zentauri-ui/zentauri-components search "loading button" --json
pnpm dlx @zentauri-ui/zentauri-components info buttons --json
pnpm dlx @zentauri-ui/zentauri-components init
pnpm dlx @zentauri-ui/zentauri-components add buttons
```

---

## What is in this repository?

| Location                     | Package name                       | Role                                                                                        |
| ---------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------- |
| `apps/component-library`     | `component-library`                | Next.js 16 app (App Router): marketing home, `/preview` docs, SEO helpers, Vercel Analytics |
| `apps/zentauri-demo-pages`   | `zentauri-demo-pages`              | Next.js 16 demo gallery for reusable landing-page layouts and theme previews                |
| `apps/zentauri-backend`      | `zentauri-backend`                 | FastAPI service for contact-form submissions backed by MongoDB                              |
| `packages/components`        | `@zentauri-ui/zentauri-components` | Source of UI primitives and hooks; built with **tsup** into `dist/` (ESM/CJS + types)       |
| `packages/shared`            | `@zentauri-ui/shared`              | Shared React chrome and utilities consumed by the apps                                      |
| `packages/eslint-config`     | `@repo/eslint-config`              | Shared ESLint presets (`base`, `next-js`, `react-internal`)                                 |
| `packages/typescript-config` | `@repo/typescript-config`          | Shared `tsconfig` fragments for apps and packages                                           |

Motion Studio is a separate visual animation editor, with its own docs and local MCP server. Run `pnpm dev:studio` to open the editor on port 5173. See the [Motion Studio workspace](products/motion-studio/README.md) and [deployment guide](docs/plans/motion-studio-migration.md).

Shared tooling: **TypeScript**, **Prettier**, **Turborepo**, **ESLint** (in the app that runs `lint`). The component package uses **Vitest** and Testing Library for unit tests.

---

## Package status and test coverage

The component package is covered by Vitest and Testing Library. For the current
package-level coverage snapshot, see
[`packages/components/README.md`](packages/components/README.md#package-status-and-test-coverage).

---

## Prerequisites

1. **Node.js** — **v24** (see `.nvmrc` and the root `engines.node`).
2. **pnpm** — The repo pins **`pnpm@9.0.0`** via the root `packageManager` field. Use that version so installs and lockfile behavior match CI and other contributors.

### Installing pnpm 9 with Corepack (recommended)

[Corepack](https://nodejs.org/api/corepack.html) ships with Node and can install the pinned pnpm version:

```sh
corepack enable
corepack prepare pnpm@9.0.0 --activate
pnpm -v   # should report 9.0.0
```

If you already use another pnpm major, switch only for this repo (for example with [Volta](https://volta.sh/) or `fnm`/`nvm`) or rely on Corepack as above.

---

## First-time setup (new developer)

Follow these steps **from the repository root** (`zentauri-ui/`).

### 1. Clone the repository

```sh
git clone <repository-url>
cd zentauri-ui
```

Use the URL your team uses (for example the [GitHub source](https://github.com/ShubhamTiwari909/zentauri-ui)).

### 2. Use the correct Node and pnpm versions

- Ensure Node **≥ 18**.
- Enable Corepack and activate **pnpm 9.0.0** (see [Prerequisites](#prerequisites)).

### 3. Install dependencies

Workspaces are declared in `pnpm-workspace.yaml` (`apps/*`, `packages/*`). Installing once at the root links every package:

```sh
pnpm install
```

This links `component-library` to `@zentauri-ui/zentauri-components` via `workspace:*` and installs all transitive dependencies.

### 4. (Optional) Environment variables for the Next.js app

The docs app does **not** require a `.env` file for local work. For accurate canonical URLs and Open Graph metadata in production-like setups, you can set:

| Variable               | Required locally? | Purpose                                                                                                                                                                    |
| ---------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | No                | Public origin for canonical URLs, Open Graph URLs, and the sitemap. Defaults to `https://zentauri-ui.vercel.app` in production and `http://localhost:3000` in development. |

Create `apps/component-library/.env.local` only if you want to override defaults:

```sh
# apps/component-library/.env.local (example)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 5. Verify the workspace

**Typecheck** (runs in workspaces that define `check-types`; currently the component-library app):

```sh
pnpm check-types
```

**Production build** (builds dependencies first per `turbo.json` → `dependsOn: ["^build"]`):

```sh
pnpm build
```

**Lint** (runs where a `lint` script exists):

```sh
pnpm lint
```

If these succeed, your environment matches what the repo expects.

---

## Daily development

All commands below assume the **repository root** unless noted.

### Component UI checks

Use this checklist whenever you add or change a component, recipe, or docs
demo. Apply it to standalone selects and selects inside toolbars, filters,
tables, and other composite controls.

- Center the dropdown arrow vertically and leave at least 8 px between it and
  the trailing border. Reserve enough padding for the label and arrow to stay
  clear of each other, even with long labels. Use logical spacing so the arrow
  follows the layout direction.
- Check the smallest supported size and a narrow viewport in light and dark
  themes. Tab to the control and confirm the focus indicator is visible and the
  options can be opened and selected with the keyboard.
- When replacing a native select arrow, keep the native control operable and
  preserve an indicator in forced-colors mode.

### Run everything that defines `dev`

```sh
pnpm dev
```

This runs **`turbo run dev`**, which starts:

- **`@zentauri-ui/zentauri-components`** — `tsup --watch` (rebuilds `dist/` when sources change).
- **`component-library`** — `next dev` (default [http://localhost:3000](http://localhost:3000)).

Use this when you change **both** library sources and the preview app.

### Run only the documentation site

Faster when you are not editing `packages/components`:

```sh
pnpm exec turbo run dev --filter=component-library
```

### Run only the component package in watch mode

When iterating on primitives without the Next.js server:

```sh
pnpm exec turbo run dev --filter=@zentauri-ui/zentauri-components
```

### Global `turbo` (optional)

You can install [turbo](https://turborepo.dev/docs/getting-started/installation) globally and run `turbo dev` / `turbo build --filter=...` instead of `pnpm exec turbo …`.

---

## Root scripts (cheat sheet)

| Command                 | What it does                                                                  |
| ----------------------- | ----------------------------------------------------------------------------- |
| `pnpm install`          | Install and link all workspaces                                               |
| `pnpm dev`              | `turbo run dev` — persistent dev tasks (Next + tsup watch)                    |
| `pnpm build`            | `turbo run build` — builds packages and apps; caches via Turbo                |
| `pnpm lint`             | `turbo run lint` — ESLint where defined                                       |
| `pnpm check-types`      | `turbo run check-types` — `tsc --noEmit` where defined                        |
| `pnpm format`           | Prettier write on `**/*.{ts,tsx,md}` from the root (not routed through Turbo) |
| `pnpm changeset`        | Create a Changesets release note and semver bump                              |
| `pnpm version-packages` | Apply pending changesets to package versions and changelogs                   |
| `pnpm release`          | Build and publish packages through Changesets                                 |
| `pnpm test:docs`        | Runs the docs app Vitest suite                                                |

## Release and Contribution

- Contribution guide: [`CONTRIBUTING.md`](CONTRIBUTING.md)
- Security policy: [`SECURITY.md`](SECURITY.md)
- Changelog: [`CHANGELOG.md`](CHANGELOG.md)
- Package changelog: [`packages/components/CHANGELOG.md`](packages/components/CHANGELOG.md)

Published package changes should include a changeset:

```sh
pnpm changeset
```

Maintainers can release from `main` locally after authenticating with npm and
verifying the workspace:

```sh
pnpm version-packages
pnpm release
```

The release workflow remains available for automation, but local publishing is
supported because npm provenance is not required for this package.

### Scoped commands with pnpm filters

Run a script in one workspace without `turbo`:

```sh
pnpm --filter component-library dev
pnpm --filter @zentauri-ui/zentauri-components build
```

### Component package tests

The **`test`** script is defined on `@zentauri-ui/zentauri-components`, not in the root `turbo.json`. Run:

```sh
pnpm --filter @zentauri-ui/zentauri-components test
pnpm --filter @zentauri-ui/zentauri-components test:watch
```

To regenerate the Markdown package-health tables from Vitest JSON:

```sh
pnpm --filter @zentauri-ui/zentauri-components exec vitest run --reporter=json --outputFile vitest-results.json
```

### Docs app tests

The docs app has its own Vitest tests for shared chrome and sidebar behavior:

```sh
pnpm --filter component-library test
pnpm --filter component-library test:watch
```

---

## Where to change what

- **New or updated UI primitives** (Button, Select, etc.): `packages/components/src/` then ensure `pnpm build` or watch dev passes. Consumption and Tailwind `@source` notes: [`packages/components/README.md`](packages/components/README.md).
- **Docs, previews, routes, marketing copy, SEO JSON**: `apps/component-library/` — see [`apps/component-library/README.md`](apps/component-library/README.md) for route map, `content/seo/preview/components`, and script tables.
- **Lint / TypeScript presets**: `packages/eslint-config`, `packages/typescript-config`.

The Next app sets `transpilePackages: ["@zentauri-ui/zentauri-components"]` so the workspace library is compiled as part of the app build.

---

## Monorepo mechanics (short)

- **pnpm** resolves `workspace:*` to local packages; always install from the **root** so links stay consistent.
- **Turborepo** (`turbo.json`) orchestrates `build`, `dev`, `lint`, and `check-types`. Builds depend on **`^build`** (dependencies build first). Outputs include `.next/**` and `dist/**` for caching.

### Optional: Remote cache (team / CI)

Turborepo can use [Remote Caching](https://turborepo.dev/docs/core-concepts/remote-caching) (e.g. Vercel). This is optional for local work:

```sh
pnpm exec turbo login
pnpm exec turbo link
```

---

## Troubleshooting

| Symptom                            | Things to try                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| Wrong pnpm / lockfile errors       | `corepack prepare pnpm@9.0.0 --activate`; delete `node_modules` and run `pnpm install` from root. |
| App shows stale components         | Run `pnpm build` for the library or use `pnpm dev` so `tsup --watch` updates `dist/`.             |
| Types or imports fail after a pull | `pnpm install` then `pnpm check-types` and `pnpm build`.                                          |
| Port 3000 in use                   | `pnpm --filter component-library dev -- -p 3001` (forwards `-p` to `next dev`).                   |

---

## AI Tools used

- Cursor (Composer 2.0 and 2.5)
- Chatgpt Codex (GPT 5.5)
- Claude code (Opus 4.7 and 4.8)
- Opencode (Deepseek)
- Gemini AI code assist (code review)
- Chatgpt codex connector (code review)
- Cubic AI (code review)

---

## Further reading

- [Turborepo — Running tasks](https://turborepo.dev/docs/crafting-your-repository/running-tasks)
- [Turborepo — Filtering](https://turborepo.dev/docs/crafting-your-repository/running-tasks#using-filters)
- [pnpm — Workspace](https://pnpm.io/workspaces)
- Component library consumer guide: [`packages/components/README.md`](packages/components/README.md)
- Component library app (routes, env, scripts): [`apps/component-library/README.md`](apps/component-library/README.md)
