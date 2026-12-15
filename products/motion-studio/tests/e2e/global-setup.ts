import {
  expandStagger,
  loadProject,
  playbackDuration,
  projectDuration,
  resolveForPlayback,
  sampleProject,
} from "@motion-studio/core";
import { EXPORT_TARGETS, exportProject, targetId } from "@motion-studio/exporters";
import { SAMPLE_PROJECTS, TOUR_PROJECTS } from "@motion-studio/fixtures";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFile, cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build as viteBuild } from "vite";
import { selectTargets } from "./support/matrix";

/**
 * Builds what the exported-site tests serve, from the exporters' committed snapshots:
 * - a single-file ES module of Motion, standing in for jsDelivr's "+esm" bundle, so the
 *   build-free Vanilla Motion exports run offline;
 * - every other export target of every sample, built as its README says: copied into this
 *   workspace (so it resolves the same package versions its package.json pins), type-checked with
 *   `tsc --noEmit` when it is TypeScript, then built with Vite or Astro;
 * - each feature tour sample as a build-free Vanilla page for every engine: the tour has no
 *   snapshots, so these are exported fresh each run;
 * - each sample's end state from the reference engine, which every export must finish at;
 * - the React, Vue, Svelte and Astro examples in examples/, which use exported animations in
 *   ordinary sites.
 *
 * A project whose files haven't changed since its last build is not built again.
 */
const here = fileURLToPath(new URL(".", import.meta.url));
export const BUILD_DIR = join(here, ".build");
const SNAPSHOTS = join(here, "../../packages/exporters/src/__snapshots__");
const TSC = join(here, "node_modules/.bin/tsc");
// vue-tsc and svelte-check run on TypeScript 6's JavaScript API (TypeScript 7 has none), so they
// come from the repository root, where TypeScript 6 is (ADR 0021).
const VUE_TSC = join(here, "../../node_modules/.bin/vue-tsc");
const SVELTE_CHECK = join(here, "../../node_modules/.bin/svelte-check");
const run = promisify(execFile);

async function buildMotionEsm() {
  const entry = join(BUILD_DIR, "motion-entry.js");
  await writeFile(entry, `export * from "motion";\n`);
  await viteBuild({
    root: here,
    logLevel: "warn",
    configFile: false,
    // A browser bundle, as jsDelivr's "+esm" is: no process.env left behind.
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      outDir: join(BUILD_DIR, "motion-esm"),
      emptyOutDir: true,
      lib: { entry, formats: ["es"], fileName: () => "motion.mjs" },
    },
  });
}

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)],
    ),
  );
  return nested.flat().sort();
}

async function hashOf(dir: string) {
  const hash = createHash("sha256");
  for (const file of await filesUnder(dir)) {
    hash.update(relative(dir, file));
    hash.update(await readFile(file));
  }
  return hash.digest("hex");
}

const exists = (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

type Job = { sample: string; target: string; source: string; root: string };

/** Copy a snapshot into the workspace unless an identical build is already there. */
async function prepare(job: Job): Promise<boolean> {
  const hashFile = join(BUILD_DIR, "hashes", `${job.sample}--${job.target}`);
  const hash = await hashOf(job.source);
  const previous = await readFile(hashFile, "utf8").catch(() => "");
  if (previous === hash && (await exists(join(job.root, "dist/index.html")))) return false;
  await rm(job.root, { recursive: true, force: true });
  await mkdir(job.root, { recursive: true });
  await cp(job.source, job.root, { recursive: true });
  await mkdir(join(BUILD_DIR, "hashes"), { recursive: true });
  return true;
}

async function markBuilt(job: Job) {
  await writeFile(
    join(BUILD_DIR, "hashes", `${job.sample}--${job.target}`),
    await hashOf(job.source),
  );
}

/** Type-check a TypeScript export as its build script does: tsc, vue-tsc or svelte-check. */
async function typecheck(job: Job) {
  // A CSS keyframes page with only a load animation has no TypeScript, and no tsconfig.json.
  if (!(await exists(join(job.root, "tsconfig.json")))) return;
  const [command, args] = job.target.startsWith("vue-")
    ? [VUE_TSC, ["--noEmit", "-p", job.root]]
    : job.target.startsWith("svelte-")
      ? [SVELTE_CHECK, ["--workspace", job.root, "--fail-on-warnings"]]
      : [TSC, ["--noEmit", "-p", job.root]];
  try {
    await run(command, args, { cwd: job.root });
  } catch (error) {
    const { stdout = "", stderr = "" } = error as { stdout?: string; stderr?: string };
    throw new Error(`Type check failed for ${job.sample}/${job.target}:\n${stdout}${stderr}`);
  }
}

/** Run jobs a few at a time. */
async function pool<T>(items: T[], size: number, work: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: size }, async () => {
      for (let item = queue.shift(); item; item = queue.shift()) await work(item);
    }),
  );
}

async function buildExports() {
  const jobs: Job[] = [];
  let pairs = 0;
  for (const sample of Object.keys(SAMPLE_PROJECTS)) {
    for (const target of selectTargets(await readdir(join(SNAPSHOTS, sample)))) {
      pairs++;
      // Vanilla with plain CSS and JavaScript has nothing to build: it is served as it is.
      if (target.startsWith("vanilla-css-") && target.endsWith("-js")) continue;
      jobs.push({
        sample,
        target,
        source: join(SNAPSHOTS, sample, target),
        root: join(BUILD_DIR, "projects", sample, target),
      });
    }
  }
  if (process.env.GITHUB_STEP_SUMMARY)
    await appendFile(
      process.env.GITHUB_STEP_SUMMARY,
      `Selected ${pairs} sample/target combinations across ${Object.keys(SAMPLE_PROJECTS).length} samples.\n`,
    );
  const stale = (
    await Promise.all(jobs.map(async (job) => ((await prepare(job)) ? job : null)))
  ).filter((job): job is Job => job !== null);

  // Type-check first, as each TypeScript export's build script does.
  await pool(
    stale.filter((job) => job.target.endsWith("-ts")),
    6,
    typecheck,
  );

  // Vite builds run side by side; Astro builds one at a time (each sets up global state).
  const vite = stale.filter((job) => !job.target.startsWith("astro-"));
  const astro = stale.filter((job) => job.target.startsWith("astro-"));
  await Promise.all([
    pool(vite, 4, async (job) => {
      await viteBuild({ root: job.root, logLevel: "warn" });
      await markBuilt(job);
    }),
    (async () => {
      const { build: astroBuild } = await import("astro");
      for (const job of astro) {
        await astroBuild({ root: job.root, logLevel: "warn" });
        await markBuilt(job);
      }
    })(),
  ]);
}

/**
 * What every export must show, from the reference engine: each sample's state when its load
 * animation ends, and for each hover or click timeline the values it rests at and plays to.
 */
async function writeExpectedEnds() {
  const ends: Record<string, { duration: number; values: Record<string, unknown> }> = {};
  const interactions: Record<string, unknown[]> = {};
  for (const [id, input] of Object.entries({ ...SAMPLE_PROJECTS, ...TOUR_PROJECTS })) {
    const loaded = loadProject(input);
    if (!loaded.ok) throw loaded.error;
    // Static rotation plays as part of the rotate track, so the end state includes it.
    const project = resolveForPlayback(loaded.project);
    const duration = projectDuration(project);
    ends[id] = { duration, values: Object.fromEntries(sampleProject(project, duration)) };

    interactions[id] = project.timelines
      .filter((timeline) => timeline.trigger.type !== "load")
      .map((timeline) => {
        const length = playbackDuration(project, timeline.id);
        // Only the elements this timeline moves; the rest keep their load end state.
        const moved = new Set(
          expandStagger(project)
            .timelines.find((t) => t.id === timeline.id)!
            .tracks.map((track) => track.target),
        );
        const pick = (t: number) =>
          Object.fromEntries(
            [...sampleProject(project, t, { active: timeline.id })].filter(([element]) =>
              moved.has(element),
            ),
          );
        return {
          id: timeline.id,
          trigger: timeline.trigger,
          duration: length,
          start: pick(0),
          end: pick(length),
        };
      });
  }
  await writeFile(join(BUILD_DIR, "expected-ends.json"), JSON.stringify(ends, null, 2));
  await writeFile(
    join(BUILD_DIR, "expected-interactions.json"),
    JSON.stringify(interactions, null, 2),
  );
}

/**
 * The feature tour (ADR 0024), lighter than the samples: one build-free Vanilla page per engine,
 * exported fresh into .build/tour/<sample>/<target>/.
 */
async function writeTourExports() {
  const root = join(BUILD_DIR, "tour");
  await rm(root, { recursive: true, force: true });
  for (const [id, input] of Object.entries(TOUR_PROJECTS)) {
    const loaded = loadProject(input);
    if (!loaded.ok) throw loaded.error;
    const buildFree = EXPORT_TARGETS.filter(
      (options) =>
        options.framework === "vanilla" && options.styling === "css" && options.language === "js",
    );
    for (const options of buildFree) {
      const bundle = exportProject(loaded.project, options);
      for (const file of bundle.files) {
        const path = join(root, id, targetId(options), file.path);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, file.contents);
      }
    }
  }
}

/**
 * The examples that need a build (specs/examples.spec.ts), each with its own config. They are
 * small, so they build every run; the Astro one after the Astro exports, one Astro build at a time.
 */
async function buildExamples() {
  const examples = join(here, "../../examples");
  for (const app of ["react-app", "vue-app", "svelte-app"])
    await viteBuild({ root: join(examples, app), logLevel: "warn" });
  const { build: astroBuild } = await import("astro");
  await astroBuild({ root: join(examples, "astro-site"), logLevel: "warn" });
}

export default async function globalSetup() {
  await mkdir(BUILD_DIR, { recursive: true });
  await Promise.all([buildMotionEsm(), writeExpectedEnds(), writeTourExports(), buildExports()]);
  await buildExamples();
}
