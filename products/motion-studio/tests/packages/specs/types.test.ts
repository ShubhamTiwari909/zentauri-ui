import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, inject, it } from "vitest";

const installed = inject("installed");
const require = createRequire(import.meta.url);

/** The two current TypeScript majors: 6 (the JavaScript compiler) and 7 (the native one). */
const COMPILERS = {
  "TypeScript 6": join(dirname(require.resolve("typescript/package.json")), "bin/tsc"),
  "TypeScript 7": join(dirname(require.resolve("typescript7/package.json")), "bin/tsc"),
};

/** How projects resolve packages: Node's own ESM rules, and the bundler rules Vite and Astro use. */
const RESOLUTIONS = {
  nodenext: { module: "nodenext", moduleResolution: "nodenext" },
  bundler: { module: "esnext", moduleResolution: "bundler" },
};

describe("the installed declaration files", () => {
  for (const [compiler, tsc] of Object.entries(COMPILERS)) {
    for (const [resolution, options] of Object.entries(RESOLUTIONS)) {
      it(`type-check a project with ${compiler}, ${resolution} resolution`, () => {
        const config = `tsconfig.${resolution}.json`;
        writeFileSync(
          join(installed.consumer, config),
          JSON.stringify({
            compilerOptions: {
              ...options,
              target: "es2022",
              lib: ["es2023", "dom"],
              types: [],
              strict: true,
              noEmit: true,
              // Check the published .d.ts files too, not only the code that uses them.
              skipLibCheck: false,
            },
            files: ["usage.ts"],
          }),
        );
        let output = "";
        try {
          execFileSync(process.execPath, [tsc, "-p", config], {
            cwd: installed.consumer,
            encoding: "utf8",
          });
        } catch (error) {
          output = String((error as { stdout?: string }).stdout ?? error);
        }
        // Errors in our code and our declarations only: another package's declarations are its
        // own business (framer-motion's, for one, name a DOM type that TypeScript 6 lacks).
        const ours = output
          .split("\n")
          .filter((line) => /^(usage\.ts|node_modules\/@motion-studio\/)/.test(line));
        expect(ours).toEqual([]);
      });
    }
  }
});
