import { createHash } from "node:crypto";
import { mkdtemp, writeFile, rm, realpath } from "node:fs/promises";
import { join } from "node:path";
import type { Browser, BrowserType, Page } from "playwright";
import { z } from "zod";
import {
  staggerChildren,
  canonicalJson,
  ProjectSchema,
  projectDuration,
  withoutHidden,
  resolveForPlayback,
  sampleProject,
  EFFECT_VARS,
  FILTER_VARS,
  type Project,
} from "@motion-studio/core";
import {
  diagnoseScene,
  exportProject,
  formatBundle,
  probeTimes,
  referencePage,
  type VisualReport,
  type VisualFrame,
} from "@motion-studio/exporters";
import { localRunner } from "../inspection";
import { ready, seek, sheet, compare } from "./browser";

export const visualSchema = z.strictObject({
  version: z.literal(1),
  projectId: z.string().min(1).max(160),
  revision: z.number().int().nonnegative(),
  source: z.enum(["reference", "artifact"]),
  mode: z.enum(["frame", "sheet", "preview"]),
  target: z.string().max(80).default("vanilla-css-waapi-js"),
  timesMs: z.array(z.number().nonnegative()).min(1).max(24).optional(),
  widths: z.array(z.number().int().min(320).max(1920)).min(1).max(3).optional(),
  reduced: z.boolean().default(false),
  detail: z
    .enum(["full", "summary"])
    .default("full")
    .describe(
      "summary leaves out each frame's per-layer boxes and the routine overlap warnings, keeping errors and counts. The saved report.json is always complete.",
    ),
});
type Job = {
  request: z.input<typeof visualSchema>;
  project: Project;
  cwd: string;
  signal?: AbortSignal;
  current?: () => boolean;
};
const hash = (value: unknown) => createHash("sha256").update(canonicalJson(value)).digest("hex");
const busy = new Set<string>();
const height = 900;
const max = 32 * 1024 * 1024;
const incomplete = (reason: string) => ({ status: "incomplete" as const, reason });
const unavailable = (reason: string) => ({ status: "unavailable" as const, reason });

const CONTENT_TYPES: Record<string, string> = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
};

/** The content type of a generated file, by extension; undefined for anything we do not serve. */
export function contentTypeFor(name: string): string | undefined {
  const extension = /\.([a-z0-9]+)$/.exec(name)?.[1];
  return extension ? CONTENT_TYPES[extension] : undefined;
}

/**
 * Serves an export's own files from memory and nothing else. Every generated file is served by
 * extension, so modules the entry script imports (for example behavior.js) load. A request for
 * a file the export does not contain is recorded, and loading fails rather than comparing a
 * page whose scripts never ran. `animated` pages must start at least one animation.
 */
async function load(page: Page, files: Map<string, string>, animated = false) {
  const origin = "https://motion.invalid/";
  const refused: string[] = [];
  await page.route("**/*", (route) => {
    const url = route.request().url();
    const name = url.startsWith(origin) ? url.slice(origin.length) : "";
    const type = contentTypeFor(name);
    if (name === "favicon.ico") return route.fulfill({ status: 204 });
    if (!type || !files.has(name)) {
      refused.push(name || "(external)");
      return route.abort();
    }
    return route.fulfill({
      contentType: type + ";charset=utf-8",
      body: files.get(name)!,
      headers: {
        "Content-Security-Policy":
          "default-src 'none'; img-src data:; style-src 'self' 'unsafe-inline'; script-src 'self'; base-uri 'none'",
      },
    });
  });
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  await page.goto(origin + "index.html");
  await page.evaluate(ready);
  if (refused.length)
    throw Error("The generated page requested files it does not contain: " + refused.join(", "));
  if (failures.length) throw Error("The generated page raised an error: " + failures[0]);
  if (animated && !(await page.evaluate(() => document.getAnimations().length)))
    throw Error("The generated page did not start any animation.");
}

export async function renderScene(
  { request, project, cwd, signal, current }: Job,
  runner: Pick<BrowserType, "launch" | "name"> | undefined = localRunner(),
) {
  if (!runner) return unavailable("Enable MOTION_STUDIO_INSPECT=1 with local Playwright Chromium.");
  const root = await realpath(cwd);
  if (busy.has(root)) return incomplete("A render is already running.");
  busy.add(root);
  const deadline = AbortSignal.timeout(30000);
  const stop = signal ? AbortSignal.any([deadline, signal]) : deadline;
  let browser: Browser | undefined, dir: string | undefined;
  const cancel = () => {
    void browser?.close().catch(() => {});
  };
  stop.addEventListener("abort", cancel, { once: true });
  try {
    stop.throwIfAborted();
    const input = visualSchema.parse(request);
    const { mode, source, projectId, revision, reduced } = input;
    const artifact = source === "artifact";
    if (artifact && input.target !== "vanilla-css-waapi-js")
      return unavailable("Only Vanilla CSS Web Animations JavaScript standalone is supported.");
    if (Buffer.byteLength(JSON.stringify(project)) > 1048576)
      return incomplete("Project exceeds 1 MiB.");
    const original = ProjectSchema.parse(project);
    const visible = withoutHidden(original).project;
    if (
      visible.elements.length > 256 ||
      visible.timelines.length > 32 ||
      visible.elements.some((e) => e.type === "text" && e.content.length > 2048) ||
      visible.timelines.flatMap((t) => t.tracks).length > 256
    )
      return incomplete("Scene exceeds the local layer, timeline, text or track limit.");
    if (
      visible.elements.some(
        (e) =>
          e.type === "image" &&
          !/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(e.src),
      )
    )
      return incomplete("Missing asset. Embed PNG, JPEG or WebP images.");
    if (artifact && visible.timelines.some((t) => t.trigger.type !== "load"))
      return unavailable("Standalone comparison requires load timelines.");
    let expanded = 0,
      keys = 0;
    for (const timeline of visible.timelines)
      for (const track of timeline.tracks) {
        const count = track.stagger ? staggerChildren(visible, track.target).length : 1;
        expanded += count;
        keys += count * (track.keyframes.length + 5) * (timeline.playback?.plays ?? 1);
        if (expanded > 512 || keys > 50000)
          return incomplete("Scene exceeds 512 expanded tracks or 50,000 expanded keys.");
      }
    const resolved = resolveForPlayback(visible);
    const end = projectDuration(resolved);
    const widths = input.widths ?? (mode === "frame" ? [1440] : [375, 768, 1440]);
    const limit = Math.floor(24 / widths.length / (artifact ? 2 : 1));
    const times = input.timesMs ?? (mode === "frame" ? [0] : probeTimes(resolved, limit));
    if (
      new Set(widths).size !== widths.length ||
      new Set(times).size !== times.length ||
      times.some((t) => t > end) ||
      times.length > limit ||
      (mode === "frame" && times.length * widths.length !== 1)
    )
      return incomplete(
        "Choose unique widths and times within the timeline. Limit 24 captures including reference comparisons, one cell for frame.",
      );
    const reference = referencePage(visible);
    const files = new Map([
      ["index.html", reference.html],
      ["styles.css", reference.css],
    ]);
    const runtime = new Map<string, string>();
    if (artifact) {
      try {
        const bundle = await formatBundle(
          exportProject(original, {
            framework: "vanilla",
            engine: "waapi",
            language: "js",
            styling: "css",
          }),
        );
        for (const f of bundle.files) runtime.set(f.path, f.contents);
      } catch (error) {
        return unavailable(String(error));
      }
    }
    stop.throwIfAborted();
    // Playwright cannot abort launch. Keep the lock until the bounded launch settles,
    // then close any browser returned after cancellation in finally.
    try {
      browser = await runner.launch({ headless: true, channel: "chromium", timeout: 8000 });
    } catch (error) {
      if (stop.aborted) throw error;
      return unavailable("Chromium could not start. Check the local installation.");
    }
    stop.throwIfAborted();
    const context = await browser.newContext({
      offline: true,
      serviceWorkers: "block",
      deviceScaleFactor: 1,
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    const ref = await context.newPage();
    await load(ref, files);
    const site = artifact ? await context.newPage() : null;
    if (site)
      await load(
        site,
        runtime,
        visible.timelines.some((t) => t.tracks.length > 0),
      );
    const canvas = await context.newPage();
    const fonts = visible.elements
      .filter((e) => e.type === "text" && e.style.fontFamily && e.style.fontFamily !== "system")
      .map((e) => e.id);
    const frames: VisualFrame[] = [];
    let bytes = 0;
    const vars = { ...EFFECT_VARS, ...FILTER_VARS, draw: "--ms-draw" };
    for (const width of widths) {
      await ref.setViewportSize({ width, height });
      await site?.setViewportSize({ width, height });
      for (const time of times) {
        stop.throwIfAborted();
        const values = Array.from(sampleProject(resolved, reduced ? end : time));
        const expected = await ref.evaluate(seek, { time: null, values, vars, fonts });
        if (expected.layers.length > 512) return incomplete("Too many expanded layers.");
        const measured = site
          ? await site.evaluate(seek, { time: reduced ? null : time, values: null, vars, fonts })
          : expected;
        const issues = diagnoseScene(
          measured,
          width,
          height,
          reduced || time === end,
          site ? expected : undefined,
        );
        const png = (await (site ?? ref).screenshot({ omitBackground: true })).toString("base64");
        const frame: VisualFrame = { ...measured, width, time, png, issues };
        if (site) {
          const a = (await ref.screenshot({ omitBackground: true })).toString("base64");
          const diff = await canvas.evaluate(compare, { a, b: png, width, height });
          Object.assign(frame, diff);
          if (diff.changedPixels > width * height * 0.001)
            issues.push({
              code: "pixels",
              severity: "error",
              message: "Pixel difference exceeds 0.1%",
              elementId: "",
              path: "project",
              suggestion: "Inspect the highlighted pixels.",
            });
        }
        bytes += Buffer.byteLength(JSON.stringify(frame));
        if (bytes > max) return incomplete("Report exceeds 32 MiB.");
        frames.push(frame);
      }
    }
    const issues = frames.flatMap((f) => f.issues);
    const missing = issues.some((i) => i.severity === "incomplete");
    const report: VisualReport = {
      version: 1,
      source,
      mode,
      projectId,
      revision,
      digest: hash(original),
      ...(site ? { artifactDigest: hash([...runtime]) } : {}),
      browser: runner.name() + " " + browser.version(),
      scale: 1,
      height,
      reduced,
      assets: missing ? "missing" : "ready",
      frames,
      status: missing
        ? "incomplete"
        : issues.some((i) => i.severity === "error")
          ? "failed"
          : "passed",
    };
    const image =
      frames.length === 1
        ? frames[0]!.png
        : await canvas.evaluate(
            sheet,
            frames.map(({ png, width, time }) => ({ png, width, time })),
          );
    const json = JSON.stringify(report);
    const summary = {
      ...report,
      frames: frames.map(({ png: _png, diff: _diff, ...f }, i) => {
        const full = {
          ...f,
          image: "report.json#/frames/" + i + "/png",
          ...(_diff ? { diff: "report.json#/frames/" + i + "/diff" } : {}),
        };
        if (input.detail === "full") return full;
        const { layers, issues, ...rest } = full;
        const counts: Record<string, number> = {};
        for (const issue of issues) counts[issue.code] = (counts[issue.code] ?? 0) + 1;
        return {
          ...rest,
          layerCount: layers.length,
          issueCounts: counts,
          issues: issues.filter((issue) => issue.severity !== "warning"),
        };
      }),
    };
    if (
      Buffer.byteLength(json) +
        image.length +
        2 * Buffer.byteLength(JSON.stringify(summary, null, 2)) >
      max
    )
      return incomplete("Job output exceeds 32 MiB.");
    stop.throwIfAborted();
    dir = await mkdtemp(join(root, "motion-frames-"));
    const file = join(dir, "report.json");
    await writeFile(file, json, { flag: "wx", signal: stop });
    stop.throwIfAborted();
    if (current && !current()) return incomplete("Project revision changed during capture.");
    dir = undefined;
    return { ...summary, file, image };
  } catch (error) {
    return incomplete(
      stop.aborted ? "Render cancelled or timed out." : String(error).slice(0, 400),
    );
  } finally {
    stop.removeEventListener("abort", cancel);
    await browser?.close().catch(() => {});
    busy.delete(root);
    if (dir) await rm(dir, { recursive: true, force: true });
  }
}
