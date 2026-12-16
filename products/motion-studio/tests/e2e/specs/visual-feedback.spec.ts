import { test, expect, chromium } from "@playwright/test";
import { mkdir, readFile, readdir } from "node:fs/promises";
import { diagnoseScene, type VisualReport } from "@motion-studio/exporters";
import { renderScene } from "../../../packages/mcp/src/visual";
import { card } from "../support/inspection";

const request = {
  version: 1,
  revision: 3,
  projectId: "button",
  mode: "sheet",
  source: "artifact",
  timesMs: [0, 500, 1000],
  widths: [768],
} as const;
async function capture(
  cwd: string,
  project = card(),
  widths = [768],
  reduced = false,
  source: "artifact" | "reference" = "artifact",
) {
  await mkdir(cwd, { recursive: true });
  const result = await renderScene(
    {
      project,
      cwd,
      request: { ...request, timesMs: [...request.timesMs], widths, reduced, source },
    },
    chromium,
  );
  if (!("file" in result)) throw Error(result.reason);
  expect(result.image.startsWith("iVBOR")).toBeTruthy();
  return JSON.parse(await readFile(result.file, "utf8")) as VisualReport;
}
test("compares exact exported button frames, detects wrong easing and identifies stale keys", async ({}, info) => {
  test.setTimeout(90000);
  const project = card();
  project.elements[0]!.style.backgroundColor = "#6845db";
  const first = await capture(info.outputDir, project, [375, 768, 1440]);
  expect(first.frames).toHaveLength(9);
  expect(first.frames.flatMap((f) => f.issues)).toEqual([]);
  expect(first.status).toEqual("passed");
  const second = await capture(info.outputDir, project);
  expect(second.frames.map((f) => f.png)).toEqual(first.frames.slice(3, 6).map((f) => f.png));
  project.timelines[0]!.tracks[0]!.keyframes[0]!.ease = "linear";
  const wrong = await capture(info.outputDir, project);
  expect(wrong.digest).not.toBe(first.digest);
  expect(
    wrong.frames.map((f, i) =>
      diagnoseScene(f, 768, 900, false, second.frames[i]).some((issue) => issue.code === "drift"),
    ),
  ).toEqual([false, true, false]);
});
test("three independent tracks sharing a local ID match the clock, including reduced motion", async ({}, info) => {
  const project = card(),
    intro = project.timelines[0]!;
  project.elements[0]!.style.backgroundColor = "#6845db";
  project.timelines = (["x", "y", "opacity"] as const).map((property, i) => ({
    ...intro,
    id: property,
    tracks: [
      {
        ...intro.tracks[0]!,
        id: "move",
        property,
        keyframes: [
          { t: 0, v: 0, ease: (["easeIn", "easeOut", "linear"] as const)[i]! },
          { t: 1000, v: [20, 30, 1][i]! },
        ],
      },
    ],
  }));
  for (const reduced of [false, true]) {
    const report = await capture(info.outputDir, project, [768], reduced);
    expect(report.frames.flatMap((f) => f.issues)).toEqual([]);
    expect(report.frames[1]!.layers[0]!.opacity).toBeCloseTo(reduced ? 1 : 0.5);
  }
});
test("flags clipped layers and unverified fonts", async ({}, info) => {
  const project = card();
  project.elements[0]!.frame.y = -500;
  const report = await capture(info.outputDir, project, [768], false, "reference");
  expect(report.frames.at(-1)!.issues.map((i) => i.code)).toEqual(
    expect.arrayContaining(["stage", "viewport"]),
  );
  expect(report.artifactDigest).toBeUndefined();
  const text = {
    ...project.elements[0]!,
    type: "text" as const,
    content: "Hello",
    style: { ...project.elements[0]!.style, fontFamily: "geometric" as const },
  };
  project.elements = [text];
  expect((await capture(info.outputDir, project, [768], false, "reference")).status).toBe(
    "incomplete",
  );
});
test("preflights over-budget jobs and removes cancelled evidence", async ({}, info) => {
  const cwd = info.outputDir;
  await mkdir(cwd, { recursive: true });
  const project = card();
  const job = {
    cwd,
    project,
    request: { ...request, widths: [375, 768, 1440], timesMs: [0, 1, 2, 3, 4] },
  };
  const bad = await renderScene(job, chromium);
  expect(bad).toMatchObject({ status: "incomplete", reason: expect.stringContaining("24") });
  const abort = new AbortController();
  const result = await renderScene(
    { ...job, request: { ...job.request, timesMs: [500] }, signal: abort.signal },
    {
      name: () => "chromium",
      launch: async (options) => {
        abort.abort();
        return chromium.launch(options);
      },
    },
  );
  expect(result.status).toBe("incomplete");
  expect(await readdir(cwd)).toEqual([]);
});
test("keyboard review at 1024px rejects stale evidence and jumps to clipping", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.goto("/");
  const project = card();
  project.elements[0]!.frame.y = -500;
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await (
    await chooser
  ).setFiles({
    name: "button.motionstudio.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(page.getByText("button.motionstudio.json")).toBeVisible();
  const button = page.getByRole("button", { name: "Frames", exact: true });
  await button.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Reduced motion");
  await dialog.getByRole("button", { name: "Pin as before" }).click();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await page.emulateMedia({ colorScheme: "light" });
  await button.click();
  await expect(dialog).toContainText("Before");
  const report = await capture(info.outputDir, project, [375, 768, 1440]);
  const file = dialog.locator('input[type="file"]');
  const invalid = structuredClone(report);
  invalid.frames[0]!.png = "https://invalid.example/image.png";
  await file.setInputFiles({
    name: "report.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(invalid)),
  });
  await expect(dialog.getByRole("alert")).toContainText("Invalid frame");
  for (const digest of ["stale", report.digest]) {
    await file.setInputFiles({
      name: "report.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ ...report, digest })),
    });
    if (digest === "stale") await expect(dialog.getByRole("alert")).toContainText("mismatch");
  }
  await expect(dialog.getByRole("button", { name: /px · \d+ ms/ })).toHaveCount(9);
  await dialog.getByRole("button", { name: /768 px · 500 ms/ }).click();
  await dialog.getByRole("button", { name: "Show diff" }).click();
  await expect(dialog.getByRole("img", { name: "Captured frame" })).toHaveAttribute("width", "768");
  await dialog.getByRole("button", { name: /Outside viewport/ }).click();
  await expect(button).toBeFocused();
});

test("discards a superseded preview and releases its workspace lock", async ({}, info) => {
  const cwd = info.outputDir;
  await mkdir(cwd, { recursive: true });
  const project = card();
  const job = {
    cwd,
    project,
    request: {
      ...request,
      mode: "preview" as const,
      source: "reference" as const,
      widths: [768],
      timesMs: [0, 500, 1000],
    },
  };
  let disconnected = false;
  const first = await renderScene(
    { ...job, current: () => false },
    {
      name: () => chromium.name(),
      launch: async (options) => {
        expect(await renderScene(job, chromium)).toMatchObject({
          status: "incomplete",
          reason: expect.stringContaining("already running"),
        });
        const browser = await chromium.launch(options);
        browser.once("disconnected", () => {
          disconnected = true;
        });
        return browser;
      },
    },
  );
  expect(first).toMatchObject({
    status: "incomplete",
    reason: expect.stringContaining("revision changed"),
  });
  expect(disconnected).toBe(true);
  expect(await readdir(cwd)).toEqual([]);
  expect(
    await renderScene(
      { ...job, request: { ...job.request, source: "artifact", target: "react-css-waapi-ts" } },
      chromium,
    ),
  ).toMatchObject({ status: "unavailable" });
});
