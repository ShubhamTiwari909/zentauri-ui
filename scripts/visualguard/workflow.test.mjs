import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  rm,
  symlink,
  writeFile,
  chmod,
  utimes,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { snapshotKey } from "./snapshot-key.mjs";

const runner = resolve("scripts/visualguard/run-container.sh");
const verifier = resolve("scripts/visualguard/verify-diagnostic.mjs");
const fullVerifier = resolve("scripts/visualguard/verify-evidence.mjs");
const summarizer = resolve("scripts/visualguard/summarize-results.mjs");
const chromeSummary = resolve(
  "scripts/visualguard/summarize-shared-chrome.mjs",
);
const ownership = resolve("scripts/visualguard/restore-ownership.sh");

test("snapshot key changes for source, untracked files, permissions and environment", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "visualguard-key-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "src"));
  const file = join(root, "src", "file.txt");
  await writeFile(file, "first");
  const original = await snapshotKey(root, "image-a");
  assert.equal(await snapshotKey(root, "image-a"), original);
  assert.notEqual(await snapshotKey(root, "image-b"), original);
  await writeFile(file, "other");
  const changed = await snapshotKey(root, "image-a");
  assert.notEqual(changed, original);
  await writeFile(join(root, "new.txt"), "untracked");
  const added = await snapshotKey(root, "image-a");
  assert.notEqual(added, changed);
  await symlink("src/file.txt", join(root, "link"));
  const linked = await snapshotKey(root, "image-a");
  assert.notEqual(linked, added);
  await chmod(file, 0o755);
  assert.notEqual(await snapshotKey(root, "image-a"), linked);
  const fileStat = await import("node:fs/promises").then((fs) => fs.stat(file));
  const beforeTime = await snapshotKey(root, "image-a");
  await utimes(file, fileStat.atime, new Date(fileStat.mtimeMs + 5000));
  assert.notEqual(await snapshotKey(root, "image-a"), beforeTime);
});

test("full modes reject filters and diagnostics reject invalid or missing selectors", () => {
  for (const args of [
    ["compare", "--case", "heading page"],
    ["update", "--project", "light-desktop"],
    ["diagnose"],
    ["diagnose", "--project", "invalid"],
    ["diagnose", "--case", "heading.*"],
    ["diagnose", "--project"],
    ["diagnose", "--project", "light-desktop", "--project", "dark-mobile"],
  ]) {
    const result = spawnSync("bash", [runner, ...args], { encoding: "utf8" });
    assert.equal(result.status, 2, `${args.join(" ")}: ${result.stderr}`);
  }
});

test("diagnostic verification rejects zero executions and errors", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "visualguard-diagnostic-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const run = () => {
    const result = spawnSync(process.execPath, [verifier], {
      encoding: "utf8",
      env: { ...process.env, VISUALGUARD_RESULTS_DIR: root },
    });
    return result;
  };
  for (const stats of [
    { expected: 0, skipped: 1, unexpected: 0, flaky: 0 },
    { expected: 1, skipped: 0, unexpected: 1, flaky: 0 },
    { expected: 1, skipped: 0, unexpected: 0, flaky: 1 },
  ]) {
    await writeFile(join(root, "results.json"), JSON.stringify({ stats }));
    assert.notEqual(run().status, 0);
  }
  await writeFile(
    join(root, "results.json"),
    JSON.stringify({
      stats: { expected: 1, skipped: 0, unexpected: 0, flaky: 0 },
    }),
  );
  const result = run();
  assert.equal(result.status, 0);
  assert.match(result.stdout, /not a full-matrix result/);
});

test("a passing diagnostic cannot pass the full-matrix evidence gate", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "visualguard-full-gate-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const reportDir = join(root, "apps/component-library/visualguard-results");
  await mkdir(reportDir, { recursive: true });
  await writeFile(
    join(reportDir, "results.json"),
    JSON.stringify({
      stats: { expected: 1, skipped: 0, unexpected: 0, flaky: 0 },
    }),
  );
  const result = spawnSync(process.execPath, [fullVerifier], {
    cwd: root,
    encoding: "utf8",
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /complete typography matrix/i);
});

test("failure summaries are bounded and retain diagnostic paths", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "visualguard-summary-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const tests = Array.from({ length: 8 }, (_, i) => ({
    projectName: `project-${i}`,
    status: "unexpected",
    results: [{ errors: [{ message: `Error: failure ${i}\nlong detail` }] }],
  }));
  await writeFile(
    join(root, "results.json"),
    JSON.stringify({
      stats: { expected: 0, unexpected: 8, skipped: 0, flaky: 0 },
      errors: [{ message: "Error: setup failed\nlong detail" }],
      suites: [{ specs: [{ title: "page", tests }] }],
    }),
  );
  const result = spawnSync(process.execPath, [summarizer], {
    encoding: "utf8",
    env: { ...process.env, VISUALGUARD_RESULTS_DIR: root },
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /3 more/);
  assert.match(result.stdout, /Setup error: Error: setup failed/);
  assert.match(result.stdout, /Full log, reports and traces/);
  assert.doesNotMatch(result.stdout, /long detail/);
  assert.doesNotMatch(result.stdout, /project-7/);
});

test("shared-chrome hints are advisory and require matching DOM regions", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "visualguard-chrome-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dir = join(root, "test", "visualguard", "page");
  await mkdir(dir, { recursive: true });
  const dom = { nodes: [{ tag: "footer", box: [0, 500, 390, 200] }] };
  await writeFile(join(dir, "production.dom.json"), JSON.stringify(dom));
  await writeFile(join(dir, "staging.dom.json"), JSON.stringify(dom));
  const result = {
    diff: { diffPixels: 20 },
    captures: {
      production: { dom: "production.dom.json" },
      staging: { dom: "staging.dom.json" },
    },
    regions: [{ box: { x: 10, y: 520, width: 30, height: 20 } }],
  };
  const run = () =>
    spawnSync(process.execPath, [chromeSummary, root], { encoding: "utf8" });
  await writeFile(join(dir, "result.json"), JSON.stringify(result));
  const broken = join(root, "broken");
  await mkdir(broken);
  await writeFile(join(broken, "result.json"), "invalid json");
  assert.match(run().stdout, /1 near the footer\. Advisory/);
  result.regions.push({ box: { x: 10, y: 100, width: 30, height: 20 } });
  await writeFile(join(dir, "result.json"), JSON.stringify(result));
  assert.equal(run().stdout, "");
});

test("ownership cleanup visits host results but skips disposable volumes and symlinks", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "visualguard-cleanup-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = join(root, "workspace");
  const bins = join(root, "bin");
  const log = join(root, "chown.log");
  const volumes = [
    "node_modules",
    "apps/component-library/node_modules",
    "packages/components/node_modules",
    "packages/shared/node_modules",
    "apps/component-library/.next",
    "packages/components/dist",
  ];
  for (const dir of [
    ...volumes,
    "apps/component-library/visualguard-results",
    "src",
  ]) {
    await mkdir(join(workspace, dir), { recursive: true });
    await writeFile(join(workspace, dir, "file"), "data");
  }
  await symlink("src/file", join(workspace, "link"));
  await mkdir(bins);
  await writeFile(
    join(bins, "chown"),
    '#!/bin/sh\nprintf "%s\\n" "$@" >> "$TEST_CHOWN_LOG"\n',
    { mode: 0o755 },
  );
  const result = spawnSync("bash", [ownership, workspace, "501:20"], {
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${bins}:${process.env.PATH}`,
      TEST_CHOWN_LOG: log,
    },
  });
  assert.equal(result.status, 0, result.stderr);
  const calls = await import("node:fs/promises").then((fs) =>
    fs.readFile(log, "utf8"),
  );
  assert.match(calls, /visualguard-results\/file/);
  assert.match(calls, /-h/);
  assert.match(calls, /src\/file/);
  for (const dir of volumes)
    assert(!calls.includes(join(workspace, dir, "file")));
  assert(!calls.includes(join(workspace, "link")));
});
