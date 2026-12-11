/**
 * Export smoke test. Verifies that every entry declared in tsup.config.ts has a
 * matching built artifact under dist/ for each `exports` condition (ESM `.mjs`,
 * CJS `.js`, and types `.d.ts`). Run after `build` and before publish so a broken
 * or stale build cannot ship with unresolvable subpaths.
 *
 * Exits 1 (and lists every missing file) if anything is absent.
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const tsupText = readFileSync(join(root, "tsup.config.ts"), "utf8");

function parseNames(constName) {
  const match = tsupText.match(
    new RegExp(`const ${constName} = \\[([\\s\\S]*?)\\] as const`),
  );
  if (!match) {
    throw new Error(`Could not parse ${constName} from tsup.config.ts`);
  }
  return [...match[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]);
}

const ui = parseNames("uiComponentNames");
const charts = parseNames("chartEntryNames");
const animations = parseNames("animationEntryNames");
const animated = parseNames("uiAnimatedComponentNames");
const hooks = parseNames("hooksEntryNames");

/** Each expected output: an ESM bundle, a CJS bundle, and a declaration file. */
const expected = [];
const add = (mjs, cjs, dts) => expected.push({ mjs, cjs, dts });

for (const name of ui) {
  add(`ui/${name}.mjs`, `ui/${name}.js`, `ui/${name}/index.d.ts`);
}
for (const name of animated) {
  add(
    `ui/${name}/animated.mjs`,
    `ui/${name}/animated.js`,
    `ui/${name}/animated/index.d.ts`,
  );
}
for (const name of charts) {
  add(`charts/${name}.mjs`, `charts/${name}.js`, `charts/${name}/index.d.ts`);
}
for (const name of animations) {
  add(
    `animations/${name}.mjs`,
    `animations/${name}.js`,
    `animations/${name}/index.d.ts`,
  );
}
for (const name of hooks) {
  add(`hooks/${name}.mjs`, `hooks/${name}.js`, `hooks/${name}/index.d.ts`);
}
// Special-cased entries from package.json exports.
add(
  "graphs/change-impact-explorer.mjs",
  "graphs/change-impact-explorer.js",
  "ui/change-impact-explorer/graph.d.ts",
);
add(
  "typography/reading-time.mjs",
  "typography/reading-time.js",
  "ui/typography/reading-time.d.ts",
);
add("hooks/utils.mjs", "hooks/utils.js", "lib/utils.d.ts");
add(
  "design-system/tokens.mjs",
  "design-system/tokens.js",
  "design-system/tokens.d.ts",
);
add("permission.mjs", "permission.js", "permission/index.d.ts");
add(
  "ui/time-travel-inspector/history.mjs",
  "ui/time-travel-inspector/history.js",
  "ui/time-travel-inspector/history.d.ts",
);

add(
  "ui/filter-builder/filters.mjs",
  "ui/filter-builder/filters.js",
  "ui/filter-builder/filters.d.ts",
);

for (const entry of ["document", "content"]) {
  const path = `ui/rich-text-field/${entry}`;
  add(`${path}.mjs`, `${path}.js`, `${path}.d.ts`);
}

if (!existsSync(dist)) {
  console.error(
    "dist/ does not exist. Run `npm run build` before checking exports.",
  );
  process.exit(1);
}

const missing = [];
for (const entry of expected) {
  for (const rel of [entry.mjs, entry.cjs, entry.dts]) {
    if (!existsSync(join(dist, rel))) {
      missing.push(rel);
    }
  }
}

if (missing.length > 0) {
  console.error(`Missing ${missing.length} built artifact(s):`);
  for (const rel of missing) {
    console.error(`  - dist/${rel}`);
  }
  process.exit(1);
}

// Check the shipped server entry and its shared chunks, not just the source barrel.
function checkServerGraph(filePath, visited = new Set()) {
  if (visited.has(filePath)) return;
  visited.add(filePath);
  const source = readFileSync(filePath, "utf8");
  assert(
    !/^\s*["']use client["']/m.test(source),
    `Client boundary in ${filePath}`,
  );
  const imports = source.matchAll(
    /\b(?:from\s+|require\(\s*|import(?:\(\s*|\s+))["']([^"']+)["']/g,
  );
  for (const [, specifier] of imports) {
    assert(
      !/^(react|react-dom|framer-motion)(\/|$)/.test(specifier),
      `Client dependency in ${filePath}`,
    );
    if (specifier.startsWith("."))
      checkServerGraph(join(dirname(filePath), specifier), visited);
  }
}

for (const extension of ["mjs", "js"]) {
  checkServerGraph(
    join(dist, "ui", "time-travel-inspector", `history.${extension}`),
  );
}
const historySpecifier =
  "@zentauri-ui/zentauri-components/ui/time-travel-inspector/history";
for (const helpers of [
  await import(historySpecifier),
  createRequire(import.meta.url)(historySpecifier),
]) {
  const history = helpers.createTimeTravelHistory([
    { id: "a", label: "Opened", timestamp: 0, state: { total: 80 } },
    { id: "b", label: "Discount", timestamp: 1, state: { total: 64 } },
  ]);
  const state = helpers.resolveTimeTravelState(history, 1);
  assert.deepEqual(state, { total: 64 });
  assert.deepEqual(helpers.diffTimeTravelStates({ total: 80 }, state), [
    { path: ["total"], type: "changed", before: 80, after: 64 },
  ]);
}

console.log(
  `Export smoke test passed: ${expected.length} entries × 3 conditions resolved under dist/.`,
);

for (const extension of ["mjs", "js"]) {
  checkServerGraph(join(dist, "typography", `reading-time.${extension}`));
}
const readingSpecifier =
  "@zentauri-ui/zentauri-components/ui/typography/reading-time";
for (const helpers of [
  await import(readingSpecifier),
  createRequire(import.meta.url)(readingSpecifier),
]) {
  const estimate = helpers.estimateReadingTime("One two", {
    mode: "approximate",
    locale: "en-US",
  });
  assert.equal(estimate.wordCount, 2);
  assert.equal(estimate.minutes, 1);
}
