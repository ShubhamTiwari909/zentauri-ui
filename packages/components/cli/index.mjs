#!/usr/bin/env node
/**
 * @file Zentauri UI Components CLI — `zentauri-components` / `zentauri-ui`
 *
 * ## Purpose
 *
 * This executable copies **selected** UI component source from the
 * `@zentauri-ui/zentauri-components` package into a consumer app’s tree, so you own the files, paths are configurable, and
 * imports are rewritten to match your `components.json` aliases.
 *
 * ## How it fits together
 *
 * ```
 *   [Your app repo]
 *        │
 *        ├── components.json    ← `init` creates this; `add` reads it
 *        └── src/...
 *
 *   [This package @ packages/components]
 *        ├── cli/index.mjs      ← this file (entry when run via bin)
 *        ├── cli/registry.json  ← list of installable component folder names
 *        └── src/ui/<name>/     ← source copied by `add`
 *        └── src/design-system/ ← shared tokens/variant maps copied by `add`
 *        └── src/charts/<type>/ ← chart source copied by `add charts/area` etc.
 *        └── src/animations/<name>/ ← animation source copied by `add animations/fade-in`
 *        └── src/hooks/<name>/  ← hooks pulled in as dependencies
 *        └── src/lib/utils.ts   ← template for `cn()` etc. if missing in app
 * ```
 *
 * - **packageRoot**: directory of the published `components` package (parent of
 *   `cli/`). Used to read `registry.json`, `src/ui`, `src/design-system`,
 *   `src/charts`, `src/hooks`, `src/lib`.
 * - **configDir**: directory containing `components.json` (may differ from
 *   `--cwd` when the config is found by walking up from `cwd`).
 *
 * ## Commands (see also `printHelp()`)
 *
 * | Command   | Role |
 * |-----------|------|
 * | `init`    | Writes `components.json` with default `aliases` + `resolvedPaths` if none exists. |
 * | `add` …   | Resolves names via registry, copies UI folders, discovers hooks, copies hook transitive closure, ensures `utils` file. |
 * | `--help`  | Prints usage text. |
 * | `--version` | Prints `version` from this package’s `package.json`. |
 *
 * ## Example sessions (terminal)
 *
 * ```bash
 * # From your Next.js app root (after init once):
 * npx zentauri-components init
 * ```
 *
 * Example stdout:
 * ```
 * Wrote /path/to/your-app/components.json
 * ```
 *
 * ```bash
 * npx zentauri-components add button
 * ```
 *
 * Example stdout (paths depend on your `resolvedPaths`):
 * ```
 * Created src/lib/utils.ts
 * Adding button…
 * Adding hook useMediaQuery…
 * Done.
 * ```
 *
 * ```bash
 * npx zentauri-components add accordion buttons inputs
 * ```
 *
 * Multiple components in one run: each line `Adding <name>…`, then hooks, then `Done.`
 *
 * ## Import rewriting
 *
 * TypeScript/JSX files are passed through `rewrite-imports.mjs` so internal
 * package paths become the consumer’s `@/…` (or whatever you set in
 * `components.json`). Non-code assets are copied byte-for-byte.
 *
 * ## Exit codes
 *
 * - Sets `process.exitCode = 1` on validation errors, missing config, unknown
 *   command, or refused `init` overwrite. Successful runs leave default exit 0.
 */

import { constants, existsSync, readFileSync, realpathSync } from "node:fs";
import {
  readFile,
  writeFile,
  mkdir,
  copyFile,
  readdir,
} from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { installRecipe } from "./install-recipe.mjs";

import {
  extractSiblingHookImports,
  rewriteImports,
} from "./rewrite-imports.mjs";

import { searchExamples } from "./search-examples.mjs";

/** Directory containing this script (`…/packages/components/cli`). */
const __dirname = dirname(fileURLToPath(import.meta.url));

const recipes = JSON.parse(
  readFileSync(join(__dirname, "recipes.json"), "utf8"),
);
const searchableExamples = { ...searchExamples, ...recipes };
const packageEntries = Object.keys(searchExamples).filter(
  (name) => searchExamples[name].packageImport,
);

/**
 * Root of the components package (`…/packages/components`), i.e. parent of `cli/`.
 * All reads from `src/ui`, `src/charts`, `src/hooks`, `registry.json`, and `package.json` are
 * relative to this path — not the consumer’s project root.
 */
const packageRoot = join(__dirname, "..");

/**
 * Loads the static registry of component folder names and optional aliases.
 *
 * @returns {object} Parsed `cli/registry.json` — expect at least
 *   `{ components: string[], nameAliases?: Record<string, string> }`.
 *
 * @example
 * // registry.json (conceptual)
 * // { "components": ["buttons", "inputs"], "nameAliases": { "btn": "buttons" } }
 */
function loadRegistry() {
  const path = join(packageRoot, "cli", "registry.json");
  return JSON.parse(readFileSync(path, "utf8"));
}

/**
 * Prints human-readable help to **stdout** (not stderr), for `-h` / `--help`.
 * Side effect only; no return value.
 *
 * @example
 * // User runs: zentauri-components --help
 * // Terminal shows multi-line Usage / Options / examples (see string below).
 */
function printHelp() {
  const reg = loadRegistry();
  const componentsList = (reg.uiComponents ?? reg.components ?? []).join("\n");
  const animationsList = (reg.animations ?? []).join("\n");
  const hooksList = (reg.hooks ?? []).join("\n");

  console.log(`Zentauri UI — copy component source into your app (shadcn-style)

Usage:
  zentauri-components init [options]              Create components.json with defaults
  zentauri-components add <component> [...]       Copy UI components (and their hooks)
  zentauri-components add --animated <component>  Copy and validate an animated UI entry
  zentauri-components add hook <hook> [...]       Copy hook source only (plus transitive hook deps)
  zentauri-components add recipe <name> [--vendor] [--dry-run]  Write an editable recipe
  zentauri-components list                        List components, charts, animations, hooks, and recipes
  zentauri-components search <task> [--json]      Find components and recipes by task or name
  zentauri-components info <name> [--json]         Show install/import details for one entry
  zentauri-components theme <hex>                 Generate compact global --zui-* theme tokens

List of components:
${componentsList}

List of animations:
${animationsList}

List of hooks:
${hooksList}

  (The zentauri-ui binary name works the same if your PATH exposes it.)

Options:
  --cwd <dir>    Working directory (default: process.cwd())
  --out <file>   Write theme CSS to a file instead of stdout
  --selector <s> CSS selector for light tokens (default: :root)
  --dark <hex>   Explicit dark-mode brand color (default: derived from <hex>)
  -h, --help     Show help
  -v, --version  Show package version

Local (no npm publish): cd to your app root, then run Node with a path to this CLI (yours may differ):
  node ../../packages/components/cli/index.mjs init
  node ../../packages/components/cli/index.mjs add button
  node ../../packages/components/cli/index.mjs add hook useWindowSize
  Only copies the requested trees; not the whole monorepo.

Use hooks from the package without copying (after npm install):
  import { useWindowSize } from "@zentauri-ui/zentauri-components/hooks/useWindowSize";

Published package:
  npx @zentauri-ui/zentauri-components init
  npx @zentauri-ui/zentauri-components add accordion buttons inputs
  npx @zentauri-ui/zentauri-components theme "#2563eb" --dark "#60a5fa" --out zentauri-theme.css

If npx does not pick the right binary:
  npx --yes --package=@zentauri-ui/zentauri-components zentauri-components init
  npx --yes --package=@zentauri-ui/zentauri-components zentauri-ui init
`);
}

/**
 * Whether a path segment should be skipped when copying into a consumer app.
 * Test files are not shipped so apps do not inherit package test suites.
 *
 * @param {string} name — file name or relative path (e.g. `Button.test.tsx`)
 * @returns {boolean}
 *
 * @example
 * isTestFile("Button.spec.tsx");  // true
 * @example
 * isTestFile("index.ts");         // false
 * @example
 * isTestFile("foo.test.utils.ts"); // true (substring ".test.")
 */
function isTestFile(name) {
  return (
    /\.(?:test|spec)\.(?:tsx?|jsx?)$/.test(name) || name.includes(".test.")
  );
}

/**
 * Recursively lists every **file** path under `dir` (directories are traversed,
 * not included in the result).
 *
 * @param {string} dir — absolute path to a directory under the package
 * @returns {Promise<string[]>} — flat list of absolute file paths
 *
 * @example
 * // Given src/ui/buttons/index.ts and src/ui/buttons/Button.tsx
 * // await walkFiles("/pkg/src/ui/buttons")
 * // => ["/pkg/src/ui/buttons/Button.tsx", "/pkg/src/ui/buttons/index.ts"]
 * // (order depends on filesystem; not sorted)
 */
async function walkFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const out = [];
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      out.push(...(await walkFiles(p)));
    } else {
      out.push(p);
    }
  }
  return out;
}

/**
 * Walks upward from `startDir` until `components.json` exists. If the command
 * starts inside a package, discovery stops at that package's `package.json`
 * boundary so monorepo root config cannot capture nested package installs.
 *
 * @param {string} startDir — typically `process.cwd()` or `--cwd` resolved path
 * @returns {string | undefined} — absolute path to `components.json` if found
 *
 * @example
 * // startDir = "/app/apps/web", file at "/app/components.json"
 * // => "/app/components.json"
 * @example
 * // No components.json in startDir or any parent
 * // => undefined
 */
async function findComponentsJson(startDir) {
  let d = startDir;
  const packagePath = findPackageJson(startDir);
  const packageBoundary = packagePath ? dirname(packagePath) : undefined;

  for (;;) {
    const p = join(d, "components.json");
    if (existsSync(p)) {
      return p;
    }
    if (packageBoundary && d === packageBoundary) {
      return undefined;
    }
    const parent = dirname(d);
    if (parent === d) {
      return undefined;
    }
    d = parent;
  }
}

/**
 * Default shape written by `init`. Consumers may edit paths to match their
 * bundler/tsconfig path aliases (`@/…`).
 *
 * @returns {{ aliases: Record<string, string>, resolvedPaths: Record<string, string> }}
 *
 * @example
 * // JSON written to disk (pretty-printed):
 * // {
 * //   "aliases": {
 * //     "ui": "@/components/ui",
 * //     "utils": "@/lib/utils",
 * //     "hooks": "@/hooks"
 * //   },
 * //   "resolvedPaths": {
 * //     "ui": "src/components/ui",
 * //     "utils": "src/lib/utils.ts",
 * //     "hooks": "src/hooks"
 * //   }
 * // }
 */
function defaultConfig() {
  return {
    aliases: {
      ui: "@/components/ui",
      animations: "@/components/animations",
      utils: "@/lib/utils",
      hooks: "@/hooks",
    },
    resolvedPaths: {
      ui: "src/components/ui",
      animations: "src/components/animations",
      utils: "src/lib/utils.ts",
      hooks: "src/hooks",
    },
  };
}

const CORE_PEERS = [
  "react",
  "react-dom",
  "class-variance-authority",
  "clsx",
  "tailwind-merge",
];

// Ordered by specificity: meta-frameworks first, generic Vite last. Vite-era
// Remix (and other Vite-based setups) also depend on `vite`, so a first-match
// scan with Vite earlier would misclassify them.
const FRAMEWORKS = [
  {
    name: "Next.js",
    deps: ["next"],
    files: ["next.config.js", "next.config.mjs", "next.config.ts"],
    source: '@source "./src/components/ui";',
    note: "Place the @source line in your global CSS file, often app/globals.css.",
  },
  {
    name: "Remix",
    deps: ["@remix-run/react", "@remix-run/node"],
    files: ["remix.config.js", "remix.config.mjs"],
    source: '@source "./app/components/ui";',
    note: 'If components.json keeps the default src/ paths, use @source "./src/components/ui" instead.',
  },
  {
    name: "Astro",
    deps: ["astro"],
    files: ["astro.config.js", "astro.config.mjs", "astro.config.ts"],
    source: '@source "./src/components/ui";',
    note: "Use this in the global stylesheet loaded by your Astro React integration.",
  },
  {
    name: "Vite",
    deps: ["vite"],
    files: ["vite.config.js", "vite.config.mjs", "vite.config.ts"],
    source: '@source "./src/components/ui";',
    note: "Place the @source line in src/index.css or the CSS file imported by your app entry.",
  },
];

function readProjectPackageJson(cwd) {
  const packagePath = join(cwd, "package.json");
  if (!existsSync(packagePath)) {
    return undefined;
  }
  try {
    return JSON.parse(readFileSync(packagePath, "utf8"));
  } catch {
    return undefined;
  }
}

function packageDependencyMap(pkg) {
  return {
    ...(pkg?.dependencies ?? {}),
    ...(pkg?.devDependencies ?? {}),
    ...(pkg?.peerDependencies ?? {}),
    ...(pkg?.optionalDependencies ?? {}),
  };
}

function detectFramework(cwd) {
  const deps = packageDependencyMap(readProjectPackageJson(cwd));
  return (
    FRAMEWORKS.find((framework) => framework.deps.some((dep) => deps[dep])) ??
    FRAMEWORKS.find((framework) =>
      framework.files.some((file) => existsSync(join(cwd, file))),
    )
  );
}

function printInitGuidance(cwd) {
  const framework = detectFramework(cwd);
  const missingCorePeers = getMissingDependencies(cwd, CORE_PEERS);
  console.log(
    `Detected framework: ${framework?.name ?? "React app (framework not detected)"}`,
  );
  console.log("\nInstall core peer dependencies:");
  console.log(`  pnpm add ${CORE_PEERS.join(" ")}`);
  console.log(`  npm install ${CORE_PEERS.join(" ")}`);
  if (missingCorePeers.length > 0) {
    console.log(`  Missing now: ${missingCorePeers.join(", ")}`);
  }
  console.log("\nTailwind v4 source scanning:");
  console.log(`  ${framework?.source ?? '@source "./src/components/ui";'}`);
  console.log(
    `  ${framework?.note ?? "Place the @source line in the global CSS file processed by Tailwind."}`,
  );
  console.log("\nOptional peers:");
  console.log("  framer-motion  # animated UI and animation entries");
  console.log("  react-icons     # icon-heavy components such as rating");
  console.log("  recharts        # chart entries");
}

function findPackageJson(startDir) {
  let d = startDir;
  for (;;) {
    const p = join(d, "package.json");
    if (existsSync(p)) {
      return p;
    }
    const parent = dirname(d);
    if (parent === d) {
      return undefined;
    }
    d = parent;
  }
}

function getMissingDependencies(cwd, deps) {
  const packagePath = findPackageJson(cwd);
  if (!packagePath) {
    return deps;
  }
  try {
    const installed = packageDependencyMap(
      JSON.parse(readFileSync(packagePath, "utf8")),
    );
    return deps.filter((dep) => !installed[dep]);
  } catch {
    return deps;
  }
}

/**
 * Ensures `add` has everything it needs to compute destination paths and rewrite
 * imports. Throws a single clear error if the config is incomplete.
 *
 * @param {object} cfg — parsed `components.json`
 * @throws {Error} if any of `aliases.{utils,hooks,ui}` or
 *   `resolvedPaths.{ui,utils,hooks}` is missing
 *
 * @example
 * // validateConfig({ aliases: {}, resolvedPaths: {} });
 * // throws:
 * // Error: components.json must define aliases.utils, aliases.hooks, and aliases.ui
 */
function validateConfig(cfg) {
  if (!cfg.aliases?.utils || !cfg.aliases?.hooks || !cfg.aliases?.ui) {
    throw new Error(
      "components.json must define aliases.utils, aliases.hooks, and aliases.ui",
    );
  }
  if (
    !cfg.resolvedPaths?.ui ||
    !cfg.resolvedPaths?.utils ||
    !cfg.resolvedPaths?.hooks
  ) {
    throw new Error(
      "components.json must define resolvedPaths.ui, resolvedPaths.utils, and resolvedPaths.hooks",
    );
  }
}

/**
 * Maps CLI input (any casing, optional registry alias) to a canonical folder name
 * under `src/ui/<name>`, `src/animations/<name>`, or `src/charts/<type>`.
 *
 * Resolution order:
 * 1. Exact key in `registry.nameAliases`
 * 2. Case-insensitive key match in `nameAliases`
 * 3. Exact match in `registry.components`
 * 4. Case-insensitive match in `registry.components`
 * 5. Otherwise throws
 *
 * @param {string} input — argv token from user, e.g. `"Btn"` or `"buttons"`
 * @param {object} registry — from `loadRegistry()`
 * @returns {string} — canonical component directory name
 * @throws {Error} when the name is unknown
 *
 * @example
 * // registry.components = ["buttons"], nameAliases = { "btn": "buttons" }
 * resolveComponentName("btn", registry);    // "buttons"
 * resolveComponentName("BUTTONS", registry); // "buttons"
 * @example
 * // resolveComponentName("typo", registry);
 * // throws: Unknown component "typo". Valid names include: ...
 */
function resolveComponentName(input, registry) {
  const aliases = registry.nameAliases ?? {};
  if (aliases[input]) {
    return aliases[input];
  }
  const lower = input.toLowerCase();
  const aliasKey = Object.keys(aliases).find((k) => k.toLowerCase() === lower);
  if (aliasKey) {
    return aliases[aliasKey];
  }
  if (registry.components.includes(input)) {
    return input;
  }
  const found = registry.components.find((c) => c.toLowerCase() === lower);
  if (found) {
    return found;
  }
  throw new Error(
    `Unknown component "${input}". Valid names include: ${registry.components.join(", ")}`,
  );
}

/**
 * @param {string} input — argv token, e.g. `useWindowSize`
 * @param {object} registry — must include `hooks` string array
 * @returns {string} — canonical hook folder name under `src/hooks`
 */
function resolveHookName(input, registry) {
  const list = registry.hooks ?? [];
  if (list.includes(input)) {
    return input;
  }
  const found = list.find((h) => h.toLowerCase() === input.toLowerCase());
  if (found) {
    return found;
  }
  throw new Error(
    `Unknown hook "${input}". Valid hooks include: ${list.join(", ")}`,
  );
}

function resolveAnyRegistryName(input, registry) {
  const slug = input.trim().toLowerCase();
  if (Object.hasOwn(recipes, slug)) return { kind: "recipe", name: slug };
  if (packageEntries.includes(slug)) return { kind: "component", name: slug };
  try {
    return { kind: "component", name: resolveComponentName(input, registry) };
  } catch {
    try {
      return { kind: "hook", name: resolveHookName(input, registry) };
    } catch {
      throw new Error(`Unknown entry "${input}". Run: zentauri-ui list`);
    }
  }
}

function isAnimatedComponent(name, registry) {
  return (registry.animatedComponents ?? []).includes(name);
}

function expandComponentDependencies(names, registry) {
  const dependencies = registry.componentDependencies ?? {};
  const expanded = [];
  const seen = new Set();
  const queue = [...names];

  while (queue.length > 0) {
    const name = queue.shift();
    if (seen.has(name)) {
      continue;
    }
    seen.add(name);
    expanded.push(name);
    for (const dependency of dependencies[name] ?? []) {
      queue.push(dependency);
    }
  }

  return expanded;
}

function printList(registry) {
  const ui = Array.from(
    new Set([
      ...(registry.uiComponents ?? registry.components ?? []),
      ...(registry.animatedComponents ?? []).filter(
        (name) => !(registry.uiComponents ?? []).includes(name),
      ),
    ]),
  );
  const charts = registry.charts ?? [];
  const animations = registry.animations ?? [];
  const hooks = registry.hooks ?? [];

  console.log("UI components:");
  console.log(ui.join("\n"));
  console.log("\nCharts:");
  console.log(charts.join("\n"));
  console.log("\nAnimations:");
  console.log(animations.join("\n"));
  console.log("\nHooks:");
  console.log(hooks.join("\n"));
  console.log("\nRecipes:");
  console.log(Object.keys(recipes).join("\n"));
}

function importPathFor(name, kind, registry) {
  const uiComponents = registry.uiComponents ?? [];

  if (kind === "hook") {
    return `@zentauri-ui/zentauri-components/hooks/${name}`;
  }
  if (name.startsWith("charts/")) {
    return `@zentauri-ui/zentauri-components/${name}`;
  }
  if (name.startsWith("animations/")) {
    return `@zentauri-ui/zentauri-components/${name}`;
  }
  if (isAnimatedComponent(name, registry) && !uiComponents.includes(name)) {
    return `@zentauri-ui/zentauri-components/ui/${name}/animated`;
  }
  return `@zentauri-ui/zentauri-components/ui/${name}`;
}

function describeEntry(name, kind, registry) {
  const usage = Object.hasOwn(searchableExamples, name)
    ? searchableExamples[name]
    : null;
  const infoCommand = `pnpm dlx @zentauri-ui/zentauri-components info ${name} --json`;
  if (kind === "recipe") {
    return {
      name,
      kind,
      description: usage.description,
      tasks: usage.tasks,
      packageImport: null,
      animatedImport: null,
      addCommand: `pnpm dlx @zentauri-ui/zentauri-components add recipe ${name}`,
      infoCommand,
      componentDependencies: usage.componentDependencies,
      ...(usage.hookDependencies?.length && {
        hookDependencies: usage.hookDependencies,
        vendorHooksCommand: `pnpm dlx @zentauri-ui/zentauri-components add hook ${usage.hookDependencies.join(" ")}`,
      }),
      vendorDependenciesCommand: `pnpm dlx @zentauri-ui/zentauri-components add ${usage.componentDependencies.join(" ")}`,
      ...(usage.peerDependencies?.length && {
        peerDependencies: usage.peerDependencies,
      }),
      docsPath: usage.docsPath,
      example: usage.code,
    };
  }

  const packageImport =
    usage?.packageImport ?? importPathFor(name, kind, registry);
  const addTarget = kind === "hook" ? `hook ${name}` : name;
  const animated = kind === "component" && isAnimatedComponent(name, registry);

  return {
    name,
    kind,
    description: usage?.description ?? null,
    tasks: usage?.tasks ?? [],
    packageImport,
    animatedImport: animated
      ? `@zentauri-ui/zentauri-components/ui/${name}/animated`
      : null,
    addCommand: usage?.packageImport
      ? null
      : `pnpm dlx @zentauri-ui/zentauri-components add ${addTarget}`,
    infoCommand,
    componentDependencies:
      kind === "component"
        ? expandComponentDependencies([name], registry).slice(1)
        : [],
    peerHints: kind === "component" ? (registry.peerHints?.[name] ?? []) : [],
    example: usage?.code ?? null,
  };
}

function printJson(result) {
  console.log(JSON.stringify({ schemaVersion: 1, ...result }, null, 2));
}

function searchWords(value) {
  return (
    value
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? []
  );
}

function searchEntries(query, registry) {
  const tokens = searchWords(query);
  const words = new Set(tokens);
  const phrase = ` ${tokens.join(" ")} `;
  const exactQuery = query.toLowerCase();
  const names = [
    ...[...registry.components, ...packageEntries].map((name) => ({
      name,
      kind: "component",
    })),
    ...registry.hooks.map((name) => ({ name, kind: "hook" })),
    ...Object.keys(recipes).map((name) => ({ name, kind: "recipe" })),
  ];
  const aliases = Object.entries(registry.nameAliases ?? {});

  return names
    .map(({ name, kind }) => {
      if (name.toLowerCase() === exactQuery) return { name, kind, score: 101 };

      const entryAliases = aliases
        .filter(([, target]) => target === name)
        .map(([alias]) => alias);
      const usage = Object.hasOwn(searchableExamples, name)
        ? searchableExamples[name]
        : null;
      const score = Math.max(
        ...[name, ...entryAliases, ...(usage?.tasks ?? [])].map((term) => {
          const termTokens = searchWords(term);
          const termPhrase = ` ${termTokens.join(" ")} `;
          if (exactQuery === term.toLowerCase() || phrase === termPhrase)
            return 100;
          const matching = termTokens.filter((token) =>
            words.has(token),
          ).length;
          if (phrase.includes(termPhrase)) return 20 + matching;
          return matching;
        }),
      );
      return { name, kind, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, 10)
    .map(({ name, kind }) => describeEntry(name, kind, registry));
}

function printSearch(query, registry, json) {
  const results = searchEntries(query, registry);
  if (json) {
    printJson({ query, results });
  } else if (results.length === 0) {
    console.log(
      `No components, hooks, or recipes matched "${query}". Try zentauri-ui list.`,
    );
  } else {
    for (const entry of results) {
      console.log(
        entry.name + (entry.description ? ` — ${entry.description}` : ""),
      );
      if (entry.kind === "recipe") console.log(`  Recipe: ${entry.docsPath}`);
      else console.log(`  Import: ${entry.packageImport}`);
      console.log(`  Usage: zentauri-ui info ${entry.name}`);
    }
  }
}

function printInfo(input, registry) {
  const { kind, name } = resolveAnyRegistryName(input, registry);
  const entry = describeEntry(name, kind, registry);
  if (kind === "recipe") {
    console.log(`Name: ${name}`);
    console.log("Type: recipe");
    console.log(`Add command: ${entry.addCommand}`);
    console.log(`Preview: ${entry.docsPath}`);
    console.log(`Vendor dependencies: ${entry.vendorDependenciesCommand}`);
    if (entry.vendorHooksCommand)
      console.log(`Vendor hooks: ${entry.vendorHooksCommand}`);
    if (entry.peerDependencies?.length)
      console.log(
        `Install peers: pnpm add ${entry.peerDependencies.join(" ")}`,
      );
    console.log(`\n${entry.description}\n\n${entry.example}`);
    return;
  }
  const peers = entry.peerHints;

  console.log(`Name: ${name}`);
  const componentType = entry.addCommand ? "addable entry" : "package entry";
  console.log(`Type: ${kind === "hook" ? "hook" : componentType}`);
  if (entry.addCommand)
    console.log(`Add command: npx zentauri-ui add ${input}`);
  if (kind === "hook") {
    console.log(`Hook-only command: npx zentauri-ui add hook ${name}`);
  }
  console.log(`Import: ${entry.packageImport}`);
  if (kind === "component" && isAnimatedComponent(name, registry)) {
    console.log(
      `Animated import: @zentauri-ui/zentauri-components/ui/${name}/animated`,
    );
    console.log(`Animated vendoring: npx zentauri-ui add --animated ${input}`);
  }
  if (peers.length > 0) {
    console.log(`Peer hints: ${peers.join(", ")}`);
  }
  if (entry.example) {
    console.log(`\n${entry.description}\n\n${entry.example}`);
  }
}

const THEME_COLOR_NAMES = [
  "blue",
  "cyan",
  "green",
  "lime",
  "mint",
  "ocean",
  "sapphire",
  "lavender",
  "ruby",
  "red",
  "slate",
  "zinc",
  "stone",
  "royal",
  "electric",
  "forest",
  "sunset",
  "magenta",
  "crimson",
  "aqua",
  "plum",
  "emerald",
  "indigo",
  "purple",
  "pink",
  "rose",
  "sky",
  "teal",
  "yellow",
  "orange",
  "gray",
  "amber",
  "violet",
];

function normalizeHexColor(input) {
  const raw = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw
      .split("")
      .map((ch) => `${ch}${ch}`)
      .join("")
      .toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw.toLowerCase()}`;
  }
  throw new Error(
    `Invalid brand color "${input}". Use a 3- or 6-digit hex color, for example "#2563eb".`,
  );
}

function hexToRgb(hex) {
  const normalized = normalizeHexColor(hex).slice(1);
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

function srgbChannelToLinear(value) {
  const channel = value / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

function linearChannelToSrgb(value) {
  const channel =
    value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, Math.round(channel * 255)));
}

function rgbToOklab({ r, g, b }) {
  const linearR = srgbChannelToLinear(r);
  const linearG = srgbChannelToLinear(g);
  const linearB = srgbChannelToLinear(b);

  const l = Math.cbrt(
    0.4122214708 * linearR + 0.5363325363 * linearG + 0.0514459929 * linearB,
  );
  const m = Math.cbrt(
    0.2119034982 * linearR + 0.6806995451 * linearG + 0.1073969566 * linearB,
  );
  const s = Math.cbrt(
    0.0883024619 * linearR + 0.2817188376 * linearG + 0.6299787005 * linearB,
  );

  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

function oklabToRgb({ l, a, b }) {
  const lPrime = l + 0.3963377774 * a + 0.2158037573 * b;
  const mPrime = l - 0.1055613458 * a - 0.0638541728 * b;
  const sPrime = l - 0.0894841775 * a - 1.291485548 * b;

  const lCubed = lPrime ** 3;
  const mCubed = mPrime ** 3;
  const sCubed = sPrime ** 3;

  return {
    r: linearChannelToSrgb(
      4.0767416621 * lCubed - 3.3077115913 * mCubed + 0.2309699292 * sCubed,
    ),
    g: linearChannelToSrgb(
      -1.2684380046 * lCubed + 2.6097574011 * mCubed - 0.3413193965 * sCubed,
    ),
    b: linearChannelToSrgb(
      -0.0041960863 * lCubed - 0.7034186147 * mCubed + 1.707614701 * sCubed,
    ),
  };
}

function rgbToOklch(rgb) {
  const lab = rgbToOklab(rgb);
  return {
    l: lab.l,
    c: Math.sqrt(lab.a ** 2 + lab.b ** 2),
    h: Math.atan2(lab.b, lab.a),
  };
}

function oklchToRgb({ l, c, h }) {
  return oklabToRgb({
    l,
    a: c * Math.cos(h),
    b: c * Math.sin(h),
  });
}

function mixHexWithWhiteInOklch(hex, weight) {
  const brand = rgbToOklch(hexToRgb(hex));
  const white = rgbToOklch({ r: 255, g: 255, b: 255 });

  return oklchToRgb({
    l: brand.l * weight + white.l * (1 - weight),
    c: brand.c * weight,
    h: brand.h,
  });
}

function readableTextColorFromRgb({ r, g, b }) {
  const linear = [r, g, b].map((value) => {
    const channel = value / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance =
    0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  return luminance > 0.56 ? "#0f172a" : "#ffffff";
}

function readableTextColor(hex) {
  return readableTextColorFromRgb(hexToRgb(hex));
}

function buildCompactThemeCss(hex, options = {}) {
  const brand = normalizeHexColor(hex);
  const darkBrand = options.dark
    ? normalizeHexColor(options.dark)
    : `color-mix(in oklch, ${brand} 72%, #ffffff)`;
  const brandFg = readableTextColor(brand);
  const darkBrandFg = options.dark
    ? readableTextColor(darkBrand)
    : readableTextColorFromRgb(mixHexWithWhiteInOklch(brand, 0.72));
  const selector = options.selector || ":root";
  const lightTokens = [
    ["--zui-ring-offset", "#f8fafc"],
    ["--zui-focus-ring", "color-mix(in oklch, var(--zui-brand) 72%, #475569)"],
    ["--zui-surface-muted", "#e2e8f0"],
    [
      "--zui-surface-soft",
      "color-mix(in oklch, var(--zui-brand) 8%, transparent)",
    ],
    [
      "--zui-surface-hover",
      "color-mix(in oklch, var(--zui-brand) 14%, transparent)",
    ],
    ["--zui-border", "color-mix(in oklch, var(--zui-brand) 24%, transparent)"],
    ["--zui-fg", "#0f172a"],
    ["--zui-fg-muted", "#475569"],
    ["--zui-brand", brand],
    ["--zui-brand-hover", "color-mix(in oklch, var(--zui-brand) 88%, #000000)"],
    ["--zui-brand-fg", brandFg],
    ["--zui-status-success", "#16a34a"],
    ["--zui-status-warning", "#d97706"],
    ["--zui-status-error", "#e11d48"],
    ["--zui-status-info", "#0284c7"],
    ...THEME_COLOR_NAMES.map((name) => [
      `--zui-color-${name}`,
      "var(--zui-brand)",
    ]),
  ];
  const darkTokens = [
    ["--zui-ring-offset-dark", "#020617"],
    [
      "--zui-focus-ring-dark",
      "color-mix(in oklch, var(--zui-brand-dark) 72%, #cbd5e1)",
    ],
    ["--zui-surface-muted-dark", "#1e293b"],
    [
      "--zui-surface-soft-dark",
      "color-mix(in oklch, var(--zui-brand-dark) 12%, transparent)",
    ],
    [
      "--zui-surface-hover-dark",
      "color-mix(in oklch, var(--zui-brand-dark) 18%, transparent)",
    ],
    [
      "--zui-border-dark",
      "color-mix(in oklch, var(--zui-brand-dark) 28%, transparent)",
    ],
    ["--zui-fg-dark", "#f8fafc"],
    ["--zui-fg-muted-dark", "#cbd5e1"],
    ["--zui-brand-dark", darkBrand],
    [
      "--zui-brand-hover-dark",
      "color-mix(in oklch, var(--zui-brand-dark) 88%, #ffffff)",
    ],
    ["--zui-brand-fg-dark", darkBrandFg],
    ["--zui-status-success-dark", "#22c55e"],
    ["--zui-status-warning-dark", "#f59e0b"],
    ["--zui-status-error-dark", "#fb7185"],
    ["--zui-status-info-dark", "#38bdf8"],
    ...THEME_COLOR_NAMES.map((name) => [
      `--zui-color-${name}-dark`,
      "var(--zui-brand-dark)",
    ]),
  ];

  const render = (scope, tokens) =>
    `${scope} {\n${tokens.map(([name, value]) => `  ${name}: ${value};`).join("\n")}\n}`;

  return [
    "/*",
    ` * Generated by zentauri-ui theme ${brand}`,
    ` * Compact global token mode: ${lightTokens.length + darkTokens.length} variables`,
    " */",
    "",
    render(selector, lightTokens),
    "",
    render(".dark", darkTokens),
    "",
  ].join("\n");
}

/**
 * Starting from hook folder names discovered in UI code, expands the set to
 * include every hook that those hooks import from **sibling** hook packages
 * (parsed via `extractSiblingHookImports`). Ensures `add` copies a consistent
 * dependency graph, not only direct imports.
 *
 * @param {string} packageRoot — components package root
 * @param {string[]} seedHooks — e.g. `["useToggle", "useMediaQuery"]`
 * @returns {Promise<string[]>} — deduplicated list of hook folder names
 *
 * @example
 * // seedHooks = ["useA"]; useA imports useB; useB imports useC
 * // => ["useA", "useB", "useC"]  (order depends on BFS/stack pop order)
 */
async function collectHookTransitiveClosure(packageRoot, seedHooks) {
  const closure = new Set(seedHooks);
  const queue = [...seedHooks];
  while (queue.length > 0) {
    const h = queue.pop();
    const hookDir = join(packageRoot, "src", "hooks", h);
    if (!existsSync(hookDir)) {
      continue;
    }
    const files = await walkFiles(hookDir);
    for (const file of files) {
      if (!/\.(tsx?|jsx?)$/.test(file)) {
        continue;
      }
      const source = await readFile(file, "utf8");
      for (const dep of extractSiblingHookImports(source)) {
        if (!closure.has(dep)) {
          closure.add(dep);
          queue.push(dep);
        }
      }
    }
  }
  return [...closure];
}

/**
 * Copies `packageRoot/src/ui/<componentName>`,
 * `packageRoot/src/animations/<name>`, or `packageRoot/src/charts/<type>` into
 * the configured destination, skipping tests, rewriting imports in TS/JS files,
 * and collecting hook folder names referenced by those files for later copying.
 *
 * @param {string} componentName — resolved registry name (directory under `src/ui`, or `charts/<type>`)
 * @param {object} config — validated `components.json`
 * @param {string} configDir — dirname(components.json)
 * @param {string} packageRoot — package containing source
 * @returns {Promise<string[]>} — hook names used by copied UI files (not yet transitive)
 * @throws {Error} if source folder is missing in the package
 *
 * @example
 * // After copy, consumer might have:
 * // src/components/ui/buttons/Button.tsx
 * // with imports pointing at @/lib/utils, @/hooks/useX, etc.
 */
async function copyUiComponent(
  componentName,
  config,
  configDir,
  packageRoot,
  registry,
) {
  const isChartEntry = componentName.startsWith("charts/");
  const isAnimationEntry = componentName.startsWith("animations/");
  const animationName = componentName.slice("animations/".length);
  const srcRoot = isChartEntry
    ? join(packageRoot, "src", "charts")
    : isAnimationEntry
      ? join(packageRoot, "src", "animations")
      : join(packageRoot, "src", "ui", componentName);
  if (!existsSync(srcRoot)) {
    throw new Error(
      `Missing package source: ${relative(packageRoot, srcRoot)}`,
    );
  }
  const animationsPath =
    config.resolvedPaths.animations ??
    join(dirname(config.resolvedPaths.ui), "animations");
  const destRoot = isChartEntry
    ? join(configDir, config.resolvedPaths.ui, "charts")
    : isAnimationEntry
      ? join(configDir, animationsPath)
      : join(configDir, config.resolvedPaths.ui, componentName);
  const files = (await walkFiles(srcRoot)).filter((absSrc) => {
    if (isAnimationEntry) {
      const relFromAnimationsRoot = relative(srcRoot, absSrc);
      return (
        relFromAnimationsRoot.startsWith("shared/") ||
        relFromAnimationsRoot.startsWith(`${animationName}/`)
      );
    }
    if (isChartEntry) {
      const relFromChartsRoot = relative(srcRoot, absSrc);
      return (
        (componentName !== "charts/activity-heatmap" &&
          relFromChartsRoot.startsWith("shared/")) ||
        relFromChartsRoot.startsWith(
          `${componentName.slice("charts/".length)}/`,
        )
      );
    }
    return true;
  });
  const usedHooks = new Set();
  const designSystemImportTarget = getDesignSystemEntryName(componentName);

  for (const absSrc of files) {
    const rel = relative(srcRoot, absSrc);
    if (isTestFile(rel)) {
      continue;
    }
    const absDest = join(destRoot, rel);
    await mkdir(dirname(absDest), { recursive: true });
    if (/\.(tsx?|jsx?)$/.test(absSrc)) {
      const raw = await readFile(absSrc, "utf8");
      const { code, usedHooks: uh } = rewriteImports(raw, {
        utilsAlias: config.aliases.utils,
        hooksAlias: config.aliases.hooks,
        uiAlias: config.aliases.ui,
        uiComponents: registry.uiComponents ?? [],
      });
      const rewrittenCode =
        isChartEntry && designSystemImportTarget
          ? code.replaceAll("../../design-system/", "../../../design-system/")
          : designSystemImportTarget
            ? rewriteDesignSystemBarrelImports(code, designSystemImportTarget)
            : code;
      for (const h of uh) {
        usedHooks.add(h);
      }
      await writeFile(absDest, rewrittenCode, "utf8");
    } else {
      await copyFile(absSrc, absDest);
    }
  }
  return [...usedHooks];
}

/**
 * Same traversal rules as {@link copyUiComponent}, but for `src/hooks/<hookName>`.
 * Used after UI copy so shared hooks land under the consumer’s `resolvedPaths.hooks`.
 *
 * @param {string} hookName — folder name under `src/hooks`
 *
 * @example
 * // Source: package src/hooks/useToggle/useToggle.ts
 * // Dest:   <configDir>/src/hooks/useToggle/useToggle.ts
 */
async function copyHookFolder(hookName, config, configDir, packageRoot) {
  const srcRoot = join(packageRoot, "src", "hooks", hookName);
  if (!existsSync(srcRoot)) {
    throw new Error(`Missing hook source: hooks/${hookName}`);
  }
  const destRoot = join(configDir, config.resolvedPaths.hooks, hookName);
  const files = await walkFiles(srcRoot);
  for (const absSrc of files) {
    const rel = relative(srcRoot, absSrc);
    if (isTestFile(rel)) {
      continue;
    }
    const absDest = join(destRoot, rel);
    await mkdir(dirname(absDest), { recursive: true });
    if (/\.(tsx?|jsx?)$/.test(absSrc)) {
      const raw = await readFile(absSrc, "utf8");
      const { code } = rewriteImports(raw, {
        utilsAlias: config.aliases.utils,
        hooksAlias: config.aliases.hooks,
        uiAlias: config.aliases.ui,
        siblingHooks: true,
      });
      await writeFile(absDest, code, "utf8");
    } else {
      await copyFile(absSrc, absDest);
    }
  }
}

/**
 * Maps registry component names to their matching design-system token file.
 */
function getDesignSystemEntryName(componentName) {
  if (componentName === "charts/activity-heatmap") return "activity-heatmap";
  if (
    componentName.startsWith("charts/") ||
    componentName.startsWith("animations/")
  ) {
    return undefined;
  }
  if (componentName === "buttons") {
    return "button";
  }
  return componentName;
}

/**
 * Narrows vendored imports from the design-system barrel to the selected token
 * file. This lets a component like `buttons` vendor `design-system/button.ts`
 * without also requiring `design-system/index.ts`.
 */
function rewriteDesignSystemBarrelImports(source, designSystemEntryName) {
  return source.replace(
    /from\s+(["'])((?:\.\.\/)+)design-system\1/g,
    (_, quote, rel) =>
      `from ${quote}${rel}design-system/${designSystemEntryName}${quote}`,
  );
}

/**
 * Extracts local design-system dependencies from a design token file.
 */
function extractDesignSystemDependencies(source) {
  const deps = new Set();
  const re = /from\s+["']\.\/([^"']+)["']/g;
  let match;
  while ((match = re.exec(source)) !== null) {
    deps.add(match[1].replace(/\.(tsx?|jsx?)$/, ""));
  }
  return [...deps];
}

/**
 * Copies only the design-system token files required by selected components,
 * plus local token dependencies such as `tokens.ts`.
 */
async function copyDesignSystemFiles(
  componentNames,
  config,
  configDir,
  packageRoot,
) {
  const srcRoot = join(packageRoot, "src", "design-system");
  if (!existsSync(srcRoot)) {
    return;
  }
  if (!config?.resolvedPaths?.ui) {
    return;
  }
  const destRoot = join(
    configDir,
    dirname(config.resolvedPaths.ui),
    "design-system",
  );
  const pending = componentNames
    .map((name) => getDesignSystemEntryName(name))
    .filter(Boolean);
  const copied = new Set();

  while (pending.length > 0) {
    const entryName = pending.shift();
    if (copied.has(entryName)) {
      continue;
    }
    const absSrc = join(srcRoot, `${entryName}.ts`);
    if (!existsSync(absSrc)) {
      continue;
    }
    copied.add(entryName);
    const rel = relative(srcRoot, absSrc);
    const absDest = join(destRoot, rel);
    const raw = await readFile(absSrc, "utf8");
    for (const dep of extractDesignSystemDependencies(raw)) {
      if (!copied.has(dep)) {
        pending.push(dep);
      }
    }
    if (existsSync(absDest)) {
      continue;
    }
    await mkdir(dirname(absDest), { recursive: true });
    await writeFile(absDest, raw, "utf8");
  }
}

/**
 * If the target utils file from config does not exist, copies the package default
 * `src/lib/utils.ts` (with import paths rewritten) and logs creation.
 *
 * @example
 * // First `add` in a fresh app prints:
 * // Created src/lib/utils.ts
 * // Second `add` prints nothing here (file already exists).
 */
async function ensureUtilsFile(
  config,
  configDir,
  packageRoot,
  log = console.log,
) {
  const dest = join(configDir, config.resolvedPaths.utils);
  if (existsSync(dest)) {
    return;
  }
  await mkdir(dirname(dest), { recursive: true });
  const src = join(packageRoot, "src", "lib", "utils.ts");
  const raw = await readFile(src, "utf8");
  const { code } = rewriteImports(raw, {
    utilsAlias: config.aliases.utils,
    hooksAlias: config.aliases.hooks,
    uiAlias: config.aliases.ui,
  });
  await writeFile(dest, code, "utf8");
  log(`Created ${relative(configDir, dest)}`);
}

/**
 * Human-readable note explaining why each optional peer dependency may be
 * needed, so the install hint is self-explanatory.
 */
const PEER_HINT_REASONS = {
  "framer-motion": "only if you use animated UI or animation entries",
  "react-icons": "icons used by this component",
  recharts: "required to render charts",
  "@google/model-viewer": "required to render 3D product models",
  three: "peer dependency of @google/model-viewer",
};

/**
 * Prints optional peer-dependency install hints and Tailwind v4 scanning
 * guidance after a successful `add`. Hints come from `registry.peerHints`
 * (generated by scripts/generate-registry.mjs). Silent when nothing applies.
 *
 * @param {string[]} resolvedNames — canonical component/chart names that were added
 * @param {object} registry — from `loadRegistry()`
 * @param {object} config — validated `components.json` (for resolvedPaths.ui)
 */
function printAdoptionHints(resolvedNames, registry, config, configDir) {
  const peerHints = registry.peerHints ?? {};
  /** @type {Map<string, string[]>} peer -> component names that need it */
  const needed = new Map();
  for (const name of resolvedNames) {
    for (const peer of peerHints[name] ?? []) {
      if (!needed.has(peer)) {
        needed.set(peer, []);
      }
      needed.get(peer).push(name);
    }
  }

  if (needed.size > 0) {
    console.log(
      resolvedNames.includes("rich-text-field")
        ? "\nPeer dependencies for the selected components:"
        : "\nOptional peer dependencies:",
    );
    for (const [peer, users] of needed) {
      const reason =
        PEER_HINT_REASONS[peer] ??
        (users.includes("rich-text-field")
          ? "required by Rich Text Field"
          : "");
      console.log(
        `  - ${peer}${reason ? ` (${reason})` : ""} — used by ${users.join(", ")}`,
      );
    }
    console.log(`  Install with: npm i ${[...needed.keys()].join(" ")}`);
    const missing = getMissingDependencies(configDir, [...needed.keys()]);
    if (missing.length > 0) {
      console.log("\nMissing peer dependencies in this project:");
      for (const peer of missing) {
        console.log(`  - ${peer}`);
      }
      console.log(`  Install with: pnpm add ${missing.join(" ")}`);
    }
  }

  const uiPath = config?.resolvedPaths?.ui ?? "your components directory";
  const animationsPath =
    config?.resolvedPaths?.animations ?? "your animations directory";
  console.log(
    `\nTailwind v4: vendored files live in ${uiPath}, so they are scanned automatically when inside your app's content sources.`,
  );
  if (resolvedNames.some((name) => name.startsWith("animations/"))) {
    console.log(`  Animation files live in ${animationsPath}.`);
  }
  console.log(
    `  If you placed them elsewhere, add: @source "${uiPath}";  (light + dark: classes are paired, so the whole tree must be scanned)`,
  );
}

/**
 * `zentauri-components init` — writes default `components.json` next to `--cwd`.
 *
 * @param {string} cwd — resolved working directory
 *
 * @example
 * // Success stdout:
 * // Wrote /Users/me/my-app/components.json
 *
 * @example
 * // If file exists — stderr + exitCode 1, no overwrite:
 * // Refusing to overwrite existing /Users/me/my-app/components.json
 */
async function cmdInit(cwd) {
  const target = join(cwd, "components.json");
  if (existsSync(target)) {
    console.error(`Refusing to overwrite existing ${target}`);
    process.exitCode = 1;
    return;
  }
  const body = `${JSON.stringify(defaultConfig(), null, 2)}\n`;
  await writeFile(target, body, "utf8");
  console.log(`Wrote ${target}`);
  printInitGuidance(cwd);
}

async function copyVendorLicense(configDir) {
  // Keep the package notice beside components.json without overwriting a file.
  try {
    await copyFile(
      join(packageRoot, "LICENSE"),
      join(configDir, "LICENSE.zentauri-ui"),
      constants.COPYFILE_EXCL,
    );
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
}

/**
 * `zentauri-components add a b c` — full pipeline: find config, validate, utils,
 * copy each UI component, compute hook closure, copy each hook, finish.
 *
 * @param {string[]} names — positional args after `add`
 * @param {string} cwd — resolved working directory (starting point for config search)
 *
 * @example
 * // Typical stdout:
 * // Created src/lib/utils.ts
 * // Adding buttons…
 * // Adding inputs…
 * // Adding hook useMediaQuery…
 * // Done.
 *
 * @example
 * // No components.json in cwd or parents — stderr:
 * // No components.json found. Run: zentauri-components init  (or: zentauri-ui init)
 */
async function cmdAdd(names, cwd, options = {}) {
  const configPath = await findComponentsJson(cwd);
  if (!configPath) {
    console.error(
      "No components.json found. Run: zentauri-components init  (or: zentauri-ui init)",
    );
    process.exitCode = 1;
    return;
  }
  const configDir = dirname(configPath);
  const config = JSON.parse(await readFile(configPath, "utf8"));
  validateConfig(config);

  const registry = loadRegistry();
  const animated = Boolean(options.animated);
  const hookMode = names.length > 0 && names[0].toLowerCase() === "hook";
  const payload = hookMode ? names.slice(1) : names;

  if (hookMode && payload.length === 0) {
    console.error(
      "Usage: zentauri-components add hook <hookName> [more...]  (e.g. add hook useWindowSize)",
    );
    process.exitCode = 1;
    return;
  }

  if (hookMode) {
    if (animated) {
      console.error("--animated can only be used with UI component entries.");
      process.exitCode = 1;
      return;
    }
    const resolvedHooks = payload.map((n) => resolveHookName(n, registry));
    await copyVendorLicense(configDir);
    await ensureUtilsFile(config, configDir, packageRoot);
    const finalHooks = await collectHookTransitiveClosure(
      packageRoot,
      resolvedHooks,
    );
    for (const h of finalHooks) {
      console.log(`Adding hook ${h}…`);
      await copyHookFolder(h, config, configDir, packageRoot);
    }
    console.log("Done.");
    return;
  }

  const resolvedNames = payload.map((n) => resolveComponentName(n, registry));
  const requestedNames = [...resolvedNames];
  if (animated) {
    for (const name of requestedNames) {
      if (!isAnimatedComponent(name, registry)) {
        console.error(`Component "${name}" has no animated entry.`);
        process.exitCode = 1;
        return;
      }
    }
  }
  const namesToCopy = expandComponentDependencies(requestedNames, registry);

  await vendorComponents({
    namesToCopy,
    config,
    configDir,
    registry,
    animatedNames: animated ? requestedNames : [],
  });
  console.log("Done.");
  printAdoptionHints(namesToCopy, registry, config, configDir);
}

async function vendorComponents({
  namesToCopy,
  config,
  configDir,
  registry,
  animatedNames = [],
  hooks = [],
  log = console.log,
}) {
  await copyVendorLicense(configDir);
  await ensureUtilsFile(config, configDir, packageRoot, log);
  await copyDesignSystemFiles(namesToCopy, config, configDir, packageRoot);

  const allHooks = new Set(hooks);
  for (const name of namesToCopy) {
    log(`Adding ${name}…`);
    if (animatedNames.includes(name)) {
      log(`Including animated entry for ${name}…`);
    }
    const uh = await copyUiComponent(
      name,
      config,
      configDir,
      packageRoot,
      registry,
    );
    for (const h of uh) {
      allHooks.add(h);
    }
  }

  const finalHooks = await collectHookTransitiveClosure(packageRoot, [
    ...allHooks,
  ]);

  for (const h of finalHooks) {
    log(`Adding hook ${h}…`);
    await copyHookFolder(h, config, configDir, packageRoot);
  }
}

async function cmdTheme(hex, options, cwd) {
  if (!hex) {
    console.error(
      'Usage: zentauri-components theme <hex>  (e.g. theme "#2563eb" --dark "#60a5fa" --out zentauri-theme.css)',
    );
    process.exitCode = 1;
    return;
  }

  const css = buildCompactThemeCss(hex, {
    dark: options.dark,
    selector: options.selector,
  });
  if (options.out) {
    const outPath = resolve(cwd, options.out);
    await mkdir(dirname(outPath), { recursive: true });
    await writeFile(outPath, css, "utf8");
    console.log(`Wrote ${outPath}`);
    return;
  }
  console.log(css);
}

/**
 * Parses `process.argv` with `node:util.parseArgs`, dispatches `init` / `add`,
 * or prints help / version. Sets `process.exitCode` for recoverable CLI errors
 * instead of always calling `process.exit()` (except unhandled rejections
 * caught in the outer `.catch`).
 *
 * @example
 * // argv: ["node", "index.mjs", "add", "button"]
 * // => cmdAdd(["button"], cwd)
 *
 * @example
 * // argv: ["node", "index.mjs"]
 * // => printHelp(), exitCode 1
 *
 * @example
 * // argv: ["node", "index.mjs", "-v"]
 * // => "1.2.3" (whatever version is in package.json)
 */
async function main() {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
      cwd: { type: "string" },
      out: { type: "string" },
      selector: { type: "string" },
      dark: { type: "string" },
      animated: { type: "boolean" },
      vendor: { type: "boolean" },
      "dry-run": { type: "boolean" },
      json: { type: "boolean" },
    },
  });

  if (values.help) {
    printHelp();
    return;
  }
  if (values.version) {
    const pkg = JSON.parse(
      readFileSync(join(packageRoot, "package.json"), "utf8"),
    );
    console.log(pkg.version);
    return;
  }

  const cwd = values.cwd ? resolve(process.cwd(), values.cwd) : process.cwd();
  const cmd = positionals[0];
  const rest = positionals.slice(1);

  if (!cmd) {
    printHelp();
    process.exitCode = 1;
    return;
  }

  if (cmd === "init") {
    await cmdInit(cwd);
    return;
  }
  if (cmd === "list") {
    printList(loadRegistry());
    return;
  }
  if (cmd === "search") {
    const query = rest.join(" ").trim();
    if (!query) {
      throw new Error('Usage: zentauri-ui search "<task>" [--json]');
    }
    printSearch(query, loadRegistry(), values.json);
    return;
  }
  if (cmd === "info") {
    if (rest.length === 0) {
      console.error("Usage: zentauri-components info <component|hook|recipe>");
      process.exitCode = 1;
      return;
    }
    const registry = loadRegistry();
    if (values.json) {
      const { name, kind } = resolveAnyRegistryName(rest[0], registry);
      const catalog = JSON.parse(
        readFileSync(join(__dirname, "props.json"), "utf8"),
      );
      const propsSlug = name.startsWith("charts/")
        ? name.slice("charts/".length)
        : name;
      const props =
        kind === "component" && Object.hasOwn(catalog.components, propsSlug)
          ? catalog.components[propsSlug]
          : null;
      printJson({ ...describeEntry(name, kind, registry), props });
    } else {
      printInfo(rest[0], registry);
    }
    return;
  }
  if (cmd === "add") {
    if (rest.length === 0) {
      console.error(
        "Usage: zentauri-components add <component> [more...]  |  add hook <hookName> [more...]",
      );
      process.exitCode = 1;
      return;
    }
    if (rest[0] === "recipe") {
      const name = rest[1]?.toLowerCase();
      if (rest.length !== 2 || !Object.hasOwn(recipes, name) || values.animated)
        throw new Error(
          "Usage: zentauri-ui add recipe <name> [--vendor] [--dry-run]. See zentauri-ui list for recipe names.",
        );
      const recipe = recipes[name];
      const path = await findComponentsJson(cwd);
      if (!path && values.vendor)
        throw new Error("Run zentauri-ui init before using --vendor.");
      const root = path ? dirname(path) : cwd;
      const config = path
        ? JSON.parse(await readFile(path, "utf8"))
        : defaultConfig();
      validateConfig(config);
      const deps = [...CORE_PEERS, ...(recipe.peerDependencies ?? [])];
      if (!values.vendor) deps.push("@zentauri-ui/zentauri-components");
      await installRecipe({
        name,
        recipe,
        root,
        config,
        vendor: values.vendor,
        dryRun: values["dry-run"],
        missing: getMissingDependencies(root, deps),
        walkFiles,
        async stage(temp) {
          const registry = loadRegistry();
          const components = expandComponentDependencies(
            recipe.componentDependencies,
            registry,
          );
          await vendorComponents({
            namesToCopy: components,
            config,
            configDir: temp,
            registry,
            hooks: recipe.hookDependencies,
            log: () => {},
          });
        },
      });
      return;
    }
    if (values.vendor || values["dry-run"])
      throw new Error("--vendor and --dry-run require add recipe.");
    await cmdAdd(rest, cwd, { animated: values.animated });
    return;
  }
  if (cmd === "theme") {
    await cmdTheme(rest[0], values, cwd);
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exitCode = 1;
}

export {
  buildCompactThemeCss,
  cmdAdd,
  cmdInit,
  cmdTheme,
  collectHookTransitiveClosure,
  copyDesignSystemFiles,
  copyHookFolder,
  copyUiComponent,
  defaultConfig,
  detectFramework,
  findComponentsJson,
  getMissingDependencies,
  importPathFor,
  isTestFile,
  loadRegistry,
  main,
  normalizeHexColor,
  printAdoptionHints,
  printInfo,
  printList,
  resolveComponentName,
  resolveHookName,
  searchEntries,
  validateConfig,
  walkFiles,
};

function isDirectCliRun() {
  if (!process.argv[1]) {
    return false;
  }
  try {
    return (
      realpathSync(process.argv[1]) ===
      realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isDirectCliRun()) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
}
