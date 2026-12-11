import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestProject } from "vitest/node";
import { PACKAGES, REPO, type Installed } from "./support/paths";

declare module "vitest" {
  export interface ProvidedContext {
    installed: Installed;
  }
}

/**
 * Packs each package as `pnpm publish` would (publishConfig applied, workspace ranges replaced),
 * then installs the tarballs with npm in a fresh project outside the workspace, so the specs see
 * exactly what a user gets. Run `pnpm build` first: turbo's test:packages task does.
 */
export default function setup(project: TestProject) {
  const root = mkdtempSync(join(tmpdir(), "ms-packages-"));
  const tarballs = {} as Record<(typeof PACKAGES)[number], string>;
  for (const name of PACKAGES) {
    const dir = join(REPO, "packages", name);
    const { version } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as {
      version: string;
    };
    execFileSync("pnpm", ["pack", "--pack-destination", root], { cwd: dir, stdio: "pipe" });
    tarballs[name] = join(root, `motion-studio-${name}-${version}.tgz`);
  }

  const consumer = join(root, "consumer");
  cpSync(join(REPO, "tests/packages/consumer"), consumer, { recursive: true });
  writeFileSync(
    join(consumer, "package.json"),
    JSON.stringify(
      {
        name: "consumer",
        private: true,
        type: "module",
        dependencies: Object.fromEntries(
          PACKAGES.map((name) => [`@motion-studio/${name}`, `file:${tarballs[name]}`]),
        ),
      },
      null,
      2,
    ),
  );
  // npm, not pnpm: most users install with it, and it installs peer dependencies (GSAP, Motion).
  execFileSync("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], {
    cwd: consumer,
    stdio: "pipe",
  });

  project.provide("installed", { root, consumer, tarballs });
  return () => {
    if (!process.env.KEEP_PACKAGE_TESTS) rmSync(root, { recursive: true, force: true });
  };
}
