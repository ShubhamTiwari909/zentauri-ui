import { expect, test, chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { inspectExport } from "../../../packages/mcp/src/inspection";
import { card, vanilla } from "../support/inspection";

test("reviews and saves a finite sequence, then undoes in one step", async ({ page }) => {
  await page.goto("/");
  const timing = page.getByRole("button", { name: "Timing", exact: true });
  await timing.focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Total plays").fill("3");
  await page.getByRole("combobox", { name: "Direction" }).selectOption("alternate");
  await page.getByLabel("Gap (ms)").fill("100");
  await expect(page.getByRole("dialog")).toContainText("End 5000 ms");
  await page.getByRole("button", { name: "Apply timing" }).click();
  await expect(timing).toBeFocused();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const doc = JSON.parse(await readFile(await (await download).path(), "utf8"));
  expect(doc.schemaVersion).toBe(10);
  expect(doc.timelines[0].playback).toEqual({ plays: 3, gapMs: 100, direction: "alternate" });
  await page.keyboard.press((process.platform === "darwin" ? "Meta" : "Control") + "+z");
  await timing.click();
  await expect(page.getByLabel("Total plays")).toHaveValue("1");
  await page.keyboard.press("Escape");
  await expect(timing).toBeFocused();
});
test("inspects delivered repeats and reduced motion", async ({}, info) => {
  test.setTimeout(90000);
  for (const [direction, gapMs, reduced] of [
    ["alternate", 100, false],
    ["normal", 0, false],
    ["alternate", 100, true],
  ] as const) {
    const project = card();
    project.timelines[0]!.playback = { plays: 3, direction, gapMs };
    const report = await inspectExport(
      { cwd: info.outputDir, project, options: vanilla, reduced },
      chromium,
    );
    expect(report.status, JSON.stringify(report).slice(0, 900)).toBe("passed");
  }
});

test("aligns a track once on a narrow dark editor and preserves the original on undo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 760 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("slider", { name: "Playhead" }).focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("m");
  await page.getByRole("button", { name: "Timing", exact: true }).click();
  const modal = page.getByRole("dialog");
  expect(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await modal.getByRole("combobox", { name: "Align to marker" }).selectOption({ index: 1 });
  await modal.getByRole("checkbox", { name: "orb · scale" }).check();
  await modal.getByLabel("Offset (ms)").fill("-50");
  await expect(modal).toContainText("Shift 450 ms");
  await modal.getByRole("button", { name: "Apply timing" }).click();
  const times = async () => {
    const file = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    const doc = JSON.parse(await readFile(await (await file).path(), "utf8"));
    return doc.timelines[0].tracks[0].keyframes.map((k: { t: number }) => k.t);
  };
  expect(await times()).toEqual([450, 1650]);
  await page.keyboard.press((process.platform === "darwin" ? "Meta" : "Control") + "+z");
  expect(await times()).toEqual([0, 1200]);
});
