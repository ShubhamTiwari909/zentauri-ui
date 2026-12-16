import { createRequire } from "node:module";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import type { Browser, BrowserType } from "playwright";
import { canonicalJson, ProjectSchema, type Project } from "@motion-studio/core";
import {
  createDelivery,
  referenceFrames,
  targetId,
  REVIEW_WIDTHS,
  type ExportOptions,
} from "@motion-studio/exporters";
import { measure } from "./measure";

export function localRunner(): BrowserType | undefined {
  if (process.env.MOTION_STUDIO_INSPECT !== "1") return;
  try {
    return (createRequire(import.meta.url)("playwright") as { chromium: BrowserType }).chromium;
  } catch {
    return;
  }
}
type Request = {
  project: Project;
  options: ExportOptions;
  widths?: readonly number[];
  reduced?: boolean;
  signal?: AbortSignal;
  cwd: string;
};
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const incomplete = (reason: string) => ({ status: "incomplete" as const, reason });
const unavailable = (reason: string) => ({ status: "unavailable" as const, reason });
let busy = false;

/** The runner is supplied by the operator, never by an MCP request. Results are never cached. */
export async function inspectExport(
  { project, options, widths = REVIEW_WIDTHS, reduced = false, signal, cwd }: Request,
  runner: Pick<BrowserType, "launch" | "name"> | undefined = localRunner(),
) {
  if (!runner)
    return unavailable(
      "Install Playwright and Chromium beside the server and enable MOTION_STUDIO_INSPECT=1.",
    );
  if (busy) return incomplete("An inspection is already running.");
  if (
    !widths.length ||
    widths.length > 3 ||
    new Set(widths).size !== widths.length ||
    widths.some((w) => !Number.isInteger(w) || w < 320 || w > 1920)
  )
    return incomplete("Choose one to three different widths between 320 and 1920.");
  if (targetId(options) !== "vanilla-css-waapi-js" && targetId(options) !== "react-css-waapi-ts")
    return unavailable("Only WAAPI binding runtimes can be inspected.");
  if (Buffer.byteLength(JSON.stringify(project)) > 1024 * 1024)
    return incomplete("Project exceeds 1 MiB.");
  busy = true;
  let browser: Browser | undefined;
  let directory: string | undefined;
  const deadline = AbortSignal.timeout(25000);
  const stop = AbortSignal.any(signal ? [deadline, signal] : [deadline]);
  const cancel = () => {
    void browser?.close().catch(() => {});
  };
  stop.addEventListener("abort", cancel, { once: true });
  try {
    stop.throwIfAborted();
    const source = ProjectSchema.parse(project);
    if (
      source.elements.length > 256 ||
      source.timelines.length > 32 ||
      source.timelines.reduce((n, t) => n + t.tracks.length, 0) > 24
    )
      return incomplete("Inspection supports up to 256 layers, 32 timelines and 24 tracks.");
    const delivery = await createDelivery(source, options, "binding");
    const { manifest } = delivery;
    const runtime = delivery.files.find((f) => f.path === "attach-motion.js")!.contents;
    if (Buffer.byteLength(runtime) > 524288) return incomplete("Runtime exceeds 512 KiB.");
    const reference = referenceFrames(source, manifest, reduced);
    const missing = source.elements
      .filter(
        (e) =>
          !manifest.omittedIds.includes(e.id) &&
          (e.type === "image" || e.style.fontFamily !== undefined),
      )
      .map((e) => e.id);
    const issues: {
      code: string;
      message: string;
      width?: number;
      time?: number;
      slot?: string;
      property?: string;
      expected?: number;
      actual?: number;
      deviation?: number;
    }[] = [];
    const reports = [];
    const artifacts: string[] = [];
    stop.throwIfAborted();
    try {
      browser = await runner.launch({
        headless: true,
        channel: runner.name() === "chromium" ? "chromium" : "",
        timeout: 8000,
        ...(runner.name() === "chromium" && {
          args: ["--js-flags=--max-old-space-size=128"],
        }),
      });
    } catch (error) {
      return unavailable(message(error).slice(0, 320));
    }
    const browserId = runner.name() + " " + browser.version();
    const scenario = "button-rows-v1";
    const identity = {
      scenario,
      browser: browserId,
      scale: 1,
      widths,
      reduced,
      artifactDigest: manifest.artifactDigest,
      projectDigest: manifest.projectDigest,
      targetId: manifest.targetId,
    };
    const evidenceId = createHash("sha256").update(canonicalJson(identity)).digest("hex");
    for (const width of widths) {
      stop.throwIfAborted();
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        deviceScaleFactor: 1,
        offline: true,
        serviceWorkers: "block",
        reducedMotion: reduced ? "reduce" : "no-preference",
      });
      try {
        await context.route("**/*", (route) => route.abort());
        const page = await context.newPage();
        await page.setContent(
          '<!doctype html><meta charset="utf-8"><body style="margin:0;padding:24px">',
          { timeout: 4000 },
        );
        const moduleUrl = "data:text/javascript;base64," + Buffer.from(runtime).toString("base64");
        const result = await page.evaluate(measure, { ...reference, reduced, moduleUrl });
        reports.push({ width, ...result });
        const problem = (code: string, description: string, time: number, slot?: string) => {
          issues.push({ code, message: description, time, width, ...(slot && { slot }) });
        };
        if (!result.clockOk) problem("CLOCK", "Unexpected playback or reduced motion state.", 0);
        const clipped = new Set<string>();
        for (const { time, values } of result.samples)
          for (const value of values) {
            if (value.clipped && !clipped.has(value.slot)) {
              problem(
                "CLIPPING",
                "Content extends outside the fixture. Review whether clipping is intentional.",
                time,
                value.slot,
              );
              clipped.add(value.slot);
            }
            if (value.deviation > value.tolerance && issues.length < 64)
              issues.push({
                code: "DEVIATION",
                message: "Outside the reference tolerance.",
                width,
                time,
                slot: value.slot,
                property: value.property,
                expected: value.expected,
                actual: value.actual,
                deviation: value.deviation,
              });
          }
        const failure = issues.find((i) => i.width === width);
        if (failure && !directory) {
          directory = await mkdtemp(join(cwd, "motion-evidence-"));
          const middle =
            failure.time && failure.time < reference.duration
              ? failure.time
              : reference.duration / 2;
          for (const [i, time] of [0, middle, reference.duration].entries()) {
            stop.throwIfAborted();
            await page.evaluate(
              (t) => (window as unknown as { seek: (t: number) => void }).seek(t),
              time,
            );
            const bytes = await page.screenshot({ type: "jpeg", quality: 65, timeout: 2000 });
            if (bytes.length > 524288) throw Error("Evidence exceeds 512 KiB per frame.");
            const path = join(directory, i + "-" + time + "ms.jpg");
            await writeFile(path, bytes, { flag: "wx" });
            artifacts.push(path);
          }
        }
        await page.evaluate(() => (window as unknown as { dispose: () => void }).dispose());
      } finally {
        await context.close();
      }
    }
    stop.throwIfAborted();
    return {
      ...identity,
      evidenceId,
      status: issues.length ? "failed" : missing.length ? "incomplete" : "passed",
      issues,
      artifacts,
      reports,
      missing,
      scope:
        "Generated attach-motion.js on controlled button wrappers. Host styling, React lifecycle, images and custom fonts need separate review.",
    };
  } catch (error) {
    if (directory) await rm(directory, { recursive: true, force: true });
    return incomplete(
      stop.aborted ? "Inspection canceled or timed out." : message(error).slice(0, 400),
    );
  } finally {
    stop.removeEventListener("abort", cancel);
    await browser?.close().catch(() => {});
    busy = false;
  }
}
