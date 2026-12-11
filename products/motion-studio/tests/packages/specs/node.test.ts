import {
  loadProject,
  resolveForPlayback,
  sampleProject,
  type ProjectInput,
} from "@motion-studio/core";
import { checkCompatibility, ENGINES, planGsapTimeline } from "@motion-studio/engines";
import { EXPORT_TARGETS, targetId } from "@motion-studio/exporters";
import { SAMPLE_PROJECTS } from "@motion-studio/fixtures";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, inject, it } from "vitest";
import { REPO } from "../support/paths";

const installed = inject("installed");
const TIMES = [0, 150, 400, 800, 1200, 2000];

type File = { path: string; contents: string };
type Output = {
  samples: Record<string, Record<string, Record<string, unknown>>>;
  plans: Record<string, number>;
  issues: Record<string, Record<string, number>>;
  exports: Record<string, Record<string, File[]>>;
  zips: Record<string, number>;
};

function load(input: ProjectInput) {
  const loaded = loadProject(input);
  if (!loaded.ok) throw loaded.error;
  return loaded.project;
}

/**
 * The installed packages in plain Node give exactly what the workspace source gives: the same
 * sampled values, plans and compatibility, and byte for byte the export snapshots that the
 * end-to-end suite builds and runs.
 */
describe("the installed packages in Node", () => {
  let output: Output;
  beforeAll(() => {
    writeFileSync(
      join(installed.consumer, "input.json"),
      JSON.stringify({ samples: SAMPLE_PROJECTS, times: TIMES }),
    );
    execFileSync(process.execPath, ["run.mjs"], { cwd: installed.consumer, stdio: "pipe" });
    output = JSON.parse(readFileSync(join(installed.consumer, "output.json"), "utf8")) as Output;
  });

  it("can be required from CommonJS, which Node 20.19 and later allow for ES modules", () => {
    const script = [
      "const core = require('@motion-studio/core');",
      "const engines = require('@motion-studio/engines');",
      "const exporters = require('@motion-studio/exporters');",
      "process.stdout.write([core.loadProject, engines.planGsapTimeline, exporters.exportProject].map((f) => typeof f).join());",
    ].join("\n");
    const result = execFileSync(process.execPath, ["--input-type=commonjs", "-e", script], {
      cwd: installed.consumer,
      encoding: "utf8",
    });
    expect(result).toBe("function,function,function");
  });

  for (const [id, input] of Object.entries(SAMPLE_PROJECTS)) {
    it(`${id}: samples, plans and checks compatibility as the source does`, () => {
      const project = load(input);
      const playback = resolveForPlayback(project);
      for (const t of TIMES) {
        expect(output.samples[id]![t], `${id} at ${t} ms`).toEqual(
          JSON.parse(JSON.stringify(Object.fromEntries(sampleProject(playback, t)))),
        );
      }
      expect(output.plans[id]).toBe(planGsapTimeline(project).load.duration);
      for (const engine of Object.values(ENGINES)) {
        expect(output.issues[id]![engine.id]).toBe(checkCompatibility(project, engine).length);
      }
      expect(output.zips[id]).toBeGreaterThan(0);
    });

    it(`${id}: exports every target exactly as the snapshots`, () => {
      for (const options of EXPORT_TARGETS) {
        const target = targetId(options);
        const files = output.exports[id]![target]!;
        expect(files.length, target).toBeGreaterThan(0);
        for (const file of files) {
          const snapshot = join(
            REPO,
            "packages/exporters/src/__snapshots__",
            id,
            target,
            file.path,
          );
          expect(file.contents, `${target}/${file.path}`).toBe(readFileSync(snapshot, "utf8"));
        }
      }
    });
  }
});
