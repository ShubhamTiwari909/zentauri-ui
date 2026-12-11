import { GSAP_ENGINE, MOTION_ENGINE } from "@motion-studio/engines";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { publint } from "publint";
import { formatMessage } from "publint/utils";
import { describe, expect, inject, it } from "vitest";
import { installedDir, PACKAGES } from "../support/paths";

const installed = inject("installed");

type Manifest = {
  name: string;
  version: string;
  type?: string;
  sideEffects?: boolean;
  license?: string;
  exports?: unknown;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

const list = (tarball: string) =>
  execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" }).trim().split("\n");
const manifest = (tarball: string) =>
  JSON.parse(
    execFileSync("tar", ["-xzOf", tarball, "package/package.json"], { encoding: "utf8" }),
  ) as Manifest;

/** What a tarball may hold: the build, the manifest, and the readme, licence and changelog. */
const ALLOWED =
  /^package\/(package\.json|README\.md|LICENSE|CHANGELOG\.md|dist\/index\.(js|js\.map|d\.ts))$/;
const REQUIRED = ["package.json", "README.md", "dist/index.js", "dist/index.d.ts"];

describe.each(PACKAGES)("@motion-studio/%s tarball", (name) => {
  const tarball = installed.tarballs[name];

  it("holds the build and nothing from the workspace", () => {
    const files = list(tarball);
    expect(files.filter((file) => !ALLOWED.test(file))).toEqual([]);
    for (const file of REQUIRED) expect(files).toContain(`package/${file}`);
  });

  it("points its entry at the build and pins sibling packages to its own version", () => {
    const pkg = manifest(tarball);
    expect(pkg.type).toBe("module");
    expect(pkg.sideEffects).toBe(false);
    expect(pkg.license).toBeTruthy();
    expect(pkg.exports).toEqual({
      ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
      "./package.json": "./package.json",
    });
    const ranges = { ...pkg.dependencies, ...pkg.peerDependencies };
    expect(Object.values(ranges).filter((range) => range.startsWith("workspace:"))).toEqual([]);
    for (const [dependency, range] of Object.entries(ranges)) {
      if (dependency.startsWith("@motion-studio/")) expect(range).toBe(pkg.version);
    }
  });

  it("passes publint", async () => {
    const data = readFileSync(tarball);
    const { messages, pkg } = await publint({
      pack: { tarball: data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) },
      level: "warning",
      strict: true,
    });
    expect(messages.map((message) => formatMessage(message, pkg))).toEqual([]);
  });

  it("resolves its types in Node and in bundlers (are the types wrong?)", () => {
    const require = createRequire(import.meta.url);
    const cli = join(
      dirname(require.resolve("@arethetypeswrong/cli/package.json")),
      "dist/index.js",
    );
    // ESM only: CommonJS `require` of these packages is not supported, so that check is off.
    // attw exits with an error, and prints why, when it finds a problem.
    let problems = "";
    try {
      execFileSync(process.execPath, [cli, tarball, "--profile", "esm-only", "--format", "ascii"], {
        encoding: "utf8",
        env: { ...process.env, FORCE_COLOR: "0" },
      });
    } catch (error) {
      problems = String((error as { stdout?: string }).stdout ?? error);
    }
    expect(problems).toBe("");
  });

  // The API report: every exported name and type, as users see them. A change here is a change
  // to the public API, so it needs a changeset with the right bump (see CONTRIBUTING.md).
  it("matches the API report", async () => {
    const dts = readFileSync(join(installedDir(installed, name), "dist/index.d.ts"), "utf8");
    await expect(dts).toMatchFileSnapshot(`../api/${name}.d.ts`);
  });
});

describe("@motion-studio/engines peer dependencies", () => {
  it("start at the GSAP and Motion versions the parity tests and exports pin", () => {
    const pkg = manifest(installed.tarballs.engines);
    expect(pkg.peerDependencies).toEqual({
      gsap: `^${GSAP_ENGINE.packages[0]!.version}`,
      motion: `^${MOTION_ENGINE.packages[0]!.version}`,
    });
  });
});
