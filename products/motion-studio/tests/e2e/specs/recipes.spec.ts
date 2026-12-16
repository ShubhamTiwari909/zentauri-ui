import { exportProject } from "@motion-studio/exporters";
import { ProjectSchema } from "@motion-studio/core";
import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { canonicalJson, expandRecipe, loadProject } from "@motion-studio/core";
import { heroEntrance, RECIPES, STUDIO_TOKENS } from "@motion-studio/fixtures";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function save(page: Page) {
  const download = page.waitForEvent("download");
  await button(page, "Save").click();
  return JSON.parse(await readFile(await (await download).path(), "utf8"));
}
async function fresh(page: Page) {
  await page.goto("/");
  await button(page, "New").click();
  await button(page, "Add rectangle").click();
}
test("fast token matches the agent candidate, cancel and one undo preserve the original", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Layers" })
    .getByRole("button", { name: /^Backdrop/ })
    .click();
  const original = await save(page);
  const open = button(page, "Browse recipes");
  await open.click();
  const duration = page.getByLabel("Duration (ms) token");
  await duration.focus();
  await page.keyboard.press("f");
  await expect(duration).toHaveValue("fast");
  await expect(page.getByRole("dialog")).toContainText("120 / 240 ms");
  await button(page, "Show original").click();
  await button(page, "Show preview").click();
  await button(page, "Apply recipe").click();
  const loaded = loadProject(heroEntrance);
  if (!loaded.ok) throw loaded.error;
  const expected = expandRecipe(loaded.project, RECIPES[0]!, {
    bindings: { card: ["backdrop"] },
    pack: STUDIO_TOKENS,
    params: { durationMs: { token: "fast" } },
  });
  if (!expected.ok) throw Error("invalid preview");
  const hash = (doc: unknown) => createHash("sha256").update(canonicalJson(doc)).digest("hex");
  const saved = await save(page);
  expect(hash(saved)).toEqual(hash(expected.project));
  await open.click();
  await expect(button(page, "Apply recipe")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  expect(await save(page)).toEqual(saved);
  await page.keyboard.press((process.platform === "darwin" ? "Meta" : "Control") + "+z");
  expect(await save(page)).toEqual(original);
});
test("capture, download and import into a fresh local library", async ({ page }) => {
  await fresh(page);
  await button(page, "Fade in").click();
  await button(page, "Browse recipes").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Capture selection").click();
  await dialog.getByLabel("Name", { exact: true }).fill("Soft fade");
  await button(page, "Preview capture").click();
  await button(page, "Save local recipe").click();
  const download = page.waitForEvent("download");
  await button(page, "Export recipe").click();
  const path = await (await download).path();
  await page.evaluate(() => localStorage.removeItem("motion-studio:library:v1"));
  await button(page, "Cancel").click();
  await button(page, "Add rectangle").click();
  await button(page, "Browse recipes").click();
  const file = dialog.locator('input[type="file"]');
  await file.setInputFiles(path);
  await expect(dialog.getByRole("heading", { name: "Soft fade" })).toBeVisible();
  await button(page, "Save import").click();
  page.once("dialog", (prompt) => prompt.dismiss());
  await file.setInputFiles(path);
  await button(page, "Save import").click();
  await expect(dialog.getByRole("button", { name: /Soft fade/ })).toHaveCount(1);
  await button(page, "Apply recipe").click();
  await expect(page.getByRole("button", { name: /Opacity keyframe at frame/ })).toHaveCount(2);
});
for (const colorScheme of ["light", "dark"] as const)
  test("narrow keyboard review · " + colorScheme, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await fresh(page);
    await button(page, "Browse recipes").click();
    await page.setViewportSize({ width: 1024, height: 760 });
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("searchbox").fill("pointer-follow");
    await expect(dialog).toContainText("Pointer following is unsupported");
    await dialog.getByRole("searchbox").fill("hover");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("heading", { name: "Hover lift" })).toBeVisible();
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog
      .locator('input[type="file"]')
      .setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from("{") });
    await expect(dialog.getByRole("alert")).toContainText("Invalid JSON");
  });

test("word reveal exports one reading and shows every word under reduced motion", async ({
  page,
}) => {
  const content = "Hello  👋🏽\nworld";
  const source = ProjectSchema.parse({
    schemaVersion: 10,
    project: { name: "Words", width: 600, height: 400 },
    elements: [
      {
        type: "text",
        content,
        id: "title",
        name: "Title",
        frame: { x: 0, y: 0, width: 500, height: 200 },
      },
    ],
    timelines: [],
  });
  const pack = structuredClone(STUDIO_TOKENS);
  const result = expandRecipe(source, RECIPES[2]!, {
    bindings: { headline: ["title"] },
    pack,
    params: { durationMs: { token: "fast" } },
  });
  if (!result.ok) throw Error("invalid words");
  const files = () =>
    exportProject(result.project, {
      framework: "vanilla",
      engine: "waapi",
      styling: "css",
      language: "js",
    }).files;
  const exported = files();
  delete pack.tokens.fast;
  expect(files()).toEqual(exported);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("https://preview.test/**", (route) => {
    const path = new URL(route.request().url()).pathname.slice(1);
    const file = exported.find((f) => f.path === path);
    return file
      ? route.fulfill({
          body: file.contents,
          contentType: path.endsWith("css")
            ? "text/css"
            : path.endsWith("js")
              ? "text/javascript"
              : "text/html",
        })
      : route.abort();
  });
  await page.goto("https://preview.test/index.html");
  const text = page.locator('[data-ms-id="title"]');
  await expect(text.locator(":scope > span:not([aria-hidden])")).toHaveText(content, {
    useInnerText: false,
  });
  const display = text.locator(':scope > span[aria-hidden="true"]');
  await expect(display).toHaveText(content);
  const pieces = display.locator("[data-ms-id]");
  await expect(pieces).toHaveCount(3);
  for (const piece of await pieces.all()) await expect(piece).toHaveCSS("opacity", "1");
  expect(
    await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" || a.effect?.getComputedTiming().progress !== 1)
          .length,
    ),
  ).toBe(0);
});
