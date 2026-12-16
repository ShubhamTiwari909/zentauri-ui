import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { compileSequence, ProjectSchema, sampleProject } from "@motion-studio/core";
import { exportProject } from "@motion-studio/exporters";
import launch from "../../../packages/fixtures/src/choreography/launch.motionstudio.json" with { type: "json" };
import spec from "../../../packages/fixtures/src/choreography/sequence.json" with { type: "json" };

const mod = process.platform === "darwin" ? "Meta" : "Control";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function open(page: Page, file: unknown) {
  const chooser = page.waitForEvent("filechooser");
  await button(page, "Open").click();
  await (
    await chooser
  ).setFiles({
    name: "launch.motionstudio.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(file)),
  });
  await expect(page.getByText("launch.motionstudio.json")).toBeVisible();
}
test("keyboard sequence, cycle repair, cancel, bake, undo and reopen", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  await open(page, launch);
  const sequence = button(page, "Sequence"),
    dialog = page.getByRole("dialog");
  await sequence.press("Enter");
  await dialog.getByLabel("Reverse 1").check();
  await dialog.getByLabel("Sequence playhead").press("End");
  await page.keyboard.press("Escape");
  await expect(sequence).toBeFocused();
  await expect(page.locator('[data-track="panel-x"][data-t="0"]')).toHaveCount(1);
  await page.emulateMedia({ colorScheme: "light" });
  await sequence.click();
  await expect(dialog.getByLabel("Reverse 1")).not.toBeChecked();
  const anchor = (index: number) => dialog.getByRole("combobox", { name: "Start " + index });
  await anchor(2).focus();
  await anchor(2).press("End");
  await anchor(2).selectOption("row-0");
  await dialog.getByLabel("Progress 2").fill("70");
  await anchor(3).selectOption("previous");
  await dialog.getByLabel("Offset 3").fill("-100");
  await expect(dialog).toContainText("Total 1700 ms");
  await dialog.getByLabel("Duration 1").fill("2000");
  await expect(dialog).toContainText("1400–2200 ms");
  await dialog.getByLabel("Duration 1").fill("");
  await anchor(1).selectOption("row-1");
  await expect(dialog.getByRole("alert")).toContainText("Title → Dashboard → Title");
  await expect(button(page, "Bake sequence")).toBeDisabled();
  await button(page, "Go to row").click();
  await expect(anchor(1)).toBeFocused();
  await anchor(1).selectOption("absolute");
  await dialog.getByLabel("Sequence playhead").press("End");
  await expect(dialog.getByLabel("Sequence playhead")).toHaveValue("1700");
  await button(page, "Bake sequence").click();
  await expect(sequence).toBeFocused();
  const baked = page.locator('[data-track="panel-x"][data-t="700"]');
  await expect(baked).toHaveCount(1);
  const download = page.waitForEvent("download");
  await button(page, "Save").click();
  const saved = JSON.parse(await readFile(await (await download).path(), "utf8"));
  const expected = compileSequence(ProjectSchema.parse(launch), spec);
  if (!expected.ok) throw Error(expected.issues[0]!.message);
  expect(ProjectSchema.parse(saved)).toEqual(expected.project);
  await page.keyboard.press(mod + "+z");
  await expect(baked).toHaveCount(0);
  await page.reload();
  await open(page, saved);
  await expect(baked).toHaveCount(1);
  await button(page, "Retime").click();
  await button(page, "1.5×").click();
  await button(page, "Apply timing").click();
  await expect(baked).toHaveCount(0);
  await page.keyboard.press(mod + "+z");
  await expect(baked).toHaveCount(1);
});

test("remaps selection across reversal and retains the reference after reordering", async ({
  page,
}) => {
  await page.goto("/");
  await open(page, launch);
  await page.locator('[data-track="title-y"][data-t="0"]').click();
  await button(page, "Sequence").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: "Start 2" }).selectOption("row-0");
  await dialog.getByLabel("Reverse 1").check();
  await button(page, "Move down 1").click();
  await expect(dialog.getByRole("combobox", { name: "Start 1" })).toHaveValue("row-0");
  await expect(dialog).toContainText("1000–1800 ms");
  await button(page, "Bake sequence").click();
  await expect(page.locator('[data-track="title-y"][data-t="1000"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("baked CSS animations agree with the sampler before and after overlaps", async ({ page }) => {
  const result = compileSequence(ProjectSchema.parse(launch), spec);
  if (!result.ok) throw Error(result.issues[0]!.message);
  const bundle = exportProject(result.project, {
    framework: "vanilla",
    language: "js",
    styling: "css",
    engine: "keyframes",
  });
  await page.route("**/*", (route) => {
    const file = bundle.files.find((f) => "/" + f.path === new URL(route.request().url()).pathname);
    return file
      ? route.fulfill({
          contentType: file.path.endsWith("css") ? "text/css" : "text/html",
          body: file.contents,
        })
      : route.abort();
  });
  await page.goto("https://sequence.invalid/index.html");
  for (const time of [
    0, 350, 699, 700, 701, 999, 1000, 1001, 1399, 1400, 1401, 1499, 1500, 1501, 1700,
  ]) {
    const actual = await page.evaluate((t) => {
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = t;
      }
      const layer = (id: string) =>
        document.querySelector<HTMLElement>('[data-ms-id="' + id + '"]')!;
      const stage = document.querySelector("[data-ms-stage]")!.getBoundingClientRect();
      const title = layer("title"),
        panel = layer("dashboard");
      return [
        title.getBoundingClientRect().top - stage.top - title.offsetTop,
        panel.getBoundingClientRect().left - stage.left - panel.offsetLeft,
        Number(getComputedStyle(layer("cta")).opacity),
      ];
    }, time);
    const ref = sampleProject(result.project, time);
    const values = [ref.get("title")!.y, ref.get("dashboard")!.x, ref.get("cta")!.opacity];
    actual.forEach((v, i) =>
      expect(Math.abs(v - Number(values[i])), "sample " + time).toBeLessThanOrEqual(
        i === 2 ? 0.01 : 0.5,
      ),
    );
  }
});
