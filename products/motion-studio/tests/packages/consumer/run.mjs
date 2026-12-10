// Runs in plain Node, in a project that installed the packages from npm tarballs: no workspace,
// no TypeScript, no bundler. Reads input.json, writes output.json for specs/node.test.ts.
import { loadProject, resolveForPlayback, sampleProject } from "@motion-studio/core";
import { checkCompatibility, ENGINES, planGsapTimeline } from "@motion-studio/engines";
import {
  EXPORT_TARGETS,
  exportProject,
  formatBundle,
  targetId,
  zipBundle,
} from "@motion-studio/exporters";
import { readFileSync, writeFileSync } from "node:fs";

const { samples, times } = JSON.parse(readFileSync("input.json", "utf8"));
const output = { samples: {}, exports: {}, plans: {}, issues: {}, zips: {} };

for (const [id, input] of Object.entries(samples)) {
  const loaded = loadProject(input);
  if (!loaded.ok) throw loaded.error;
  const project = loaded.project;

  const playback = resolveForPlayback(project);
  output.samples[id] = Object.fromEntries(
    times.map((t) => [t, Object.fromEntries(sampleProject(playback, t))]),
  );
  output.plans[id] = planGsapTimeline(project).load.duration;
  output.issues[id] = Object.fromEntries(
    Object.values(ENGINES).map((engine) => [engine.id, checkCompatibility(project, engine).length]),
  );

  output.exports[id] = {};
  for (const options of EXPORT_TARGETS) {
    const bundle = await formatBundle(exportProject(project, options));
    output.exports[id][targetId(options)] = bundle.files.map(({ path, contents }) => ({
      path,
      contents,
    }));
  }
  output.zips[id] = zipBundle(exportProject(project)).byteLength;
}

writeFileSync("output.json", JSON.stringify(output));
