import { test, expect, type Page } from "@playwright/test";
import { unzipSync, strFromU8 } from "fflate";
import { readFile } from "node:fs/promises";
import { ProjectSchema, type Project } from "@motion-studio/core";
import { exportProject } from "@motion-studio/exporters";
import { vanilla } from "../support/inspection";

async function start(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Compose scene" }).press("Enter");
  return page.getByRole("dialog", { name: "Compose scene" });
}
async function download(page: Page, label = "Save a copy") {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: label, exact: true }).click();
  return ProjectSchema.parse(JSON.parse(await readFile(await (await pending).path(), "utf8")));
}
for (const colorScheme of ["light", "dark"] as const)
  test("keyboard composition, review, fit and undo · " + colorScheme, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    const dialog = await start(page);
    await dialog.getByLabel("Template").focus();
    await expect(dialog.getByLabel("Template")).toBeFocused();
    await page.keyboard.press("c");
    await expect(dialog.getByLabel("Template")).toHaveValue("cta");
    await dialog.getByLabel("Template").selectOption("hero");
    await dialog.getByRole("button", { name: "375 px · A" }).press("Enter");
    await expect(dialog.getByText(/335 px column/)).toBeVisible();
    const headline = dialog.getByLabel("Headline");
    await headline.fill("W".repeat(80));
    await expect(dialog.getByText(/title · TEXT_OVERFLOW/)).toBeVisible();
    await headline.fill("Build with confidence");
    await expect(dialog.getByText(/TEXT_OVERFLOW/)).toHaveCount(0);
    const replace = dialog.getByLabel("Replace current layers and timelines");
    if (await replace.isVisible()) await replace.check();
    await dialog.getByRole("button", { name: "Apply scene" }).press("Enter");
    await expect(dialog).toHaveCount(0);
    const trigger = page.getByRole("button", { name: "Compose scene" });
    await expect(trigger).toBeFocused();
    const applied = await download(page, "Save");
    expect(applied.project.width).toBe(375);
    await trigger.click();
    await dialog.getByLabel("Pin visual").check();
    await dialog.getByLabel("Headline").fill("Build with confidence. Build with confidence.");
    await dialog.getByRole("button", { name: "1440 px · B" }).click();
    const copy = await download(page);
    expect(copy.elements.find((e) => e.id === "scene-visual")).toEqual(
      applied.elements.find((e) => e.id === "scene-visual"),
    );
    await page.keyboard.press("Escape");
    expect(await download(page, "Save")).toEqual(applied);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("button", { name: "Select Title", exact: true })).toHaveCount(0);
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Open", exact: true }).click();
    page.once("dialog", (d) => d.accept());
    await (
      await chooser
    ).setFiles({
      name: "copy.motionstudio.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(copy)),
    });
    await expect(page.getByRole("button", { name: "Select Title", exact: true })).toBeVisible();
    expect(await download(page, "Save")).toEqual(copy);
  });
test("save six independent artboards and measure actual Vanilla output", async ({ page }) => {
  const dialog = await start(page);
  const copies: Project[] = [];
  for (const width of [1440, 768, 375])
    for (const variant of ["A", "B"]) {
      await dialog.getByRole("button", { name: width + " px · " + variant }).click();
      const copy = await download(page);
      expect(copy.project.width).toBe(width);
      copies.push(copy);
    }
  expect(new Set(copies.map((p) => p.project.name)).size).toBe(6);
  const pending = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save all sizes" }).click();
  const zip = unzipSync(await readFile(await (await pending).path()));
  const review = JSON.parse(strFromU8(zip["artboards/review.json"]!));
  expect(review).toHaveLength(6);
  for (const [i, copy] of copies.entries()) {
    expect(JSON.parse(strFromU8(zip["artboards/" + review[i].file]!))).toEqual(copy);
    expect(review[i].export.decision).toBe("allow");
  }
  let files = exportProject(copies[0]!, vanilla).files;
  await page.route("https://art.test/**", (route) => {
    const path = new URL(route.request().url()).pathname.split("/").at(-1);
    const file = files.find((f) => f.path === path);
    return file
      ? route.fulfill({
          body: file.contents,
          contentType: path?.endsWith(".js")
            ? "text/javascript"
            : path?.endsWith(".css")
              ? "text/css"
              : "text/html",
        })
      : route.abort();
  });
  for (const [i, project] of copies.entries()) {
    files = exportProject(project, vanilla).files;
    await page.setViewportSize({ width: project.project.width, height: project.project.height });
    await page.goto("https://art.test/" + i + "/index.html");
    const layers = await page.evaluate(async () => {
      await document.fonts.ready;
      return Array.from(document.querySelectorAll<HTMLElement>("[data-ms-id]"))
        .filter((el) => ["scene-title", "scene-body", "scene-action"].includes(el.dataset.msId!))
        .map((el) => {
          const box = el.getBoundingClientRect();
          return {
            id: el.dataset.msId,
            visible:
              box.left >= 0 &&
              box.right <= innerWidth + 0.5 &&
              box.top >= 0 &&
              box.bottom <= innerHeight + 0.5 &&
              el.scrollWidth <= el.clientWidth + 1 &&
              el.scrollHeight <= el.clientHeight + 1,
          };
        });
    });
    expect(layers).toEqual(
      ["scene-title", "scene-body", "scene-action"].map((id) => ({ id, visible: true })),
    );
  }
});

test("browser metrics preserve multilingual text and report contrast and large type", async ({
  page,
}) => {
  const dialog = await start(page);
  await dialog.getByRole("button", { name: "375 px · A" }).click();
  const title = "建立信心，輕鬆製作動畫".repeat(8);
  const body = "حركة قابلة للتعديل";
  await dialog.getByLabel("Headline").fill(title);
  await dialog.getByLabel("Body copy").fill(body);
  await dialog.getByLabel("Accent").fill("#ffffff");
  await expect(dialog.getByText(/action · LOW_CONTRAST/)).toBeVisible();
  await dialog.getByRole("slider", { name: /Type scale/ }).press("End");
  await expect(dialog.getByText(/Type scale · 2×/)).toBeVisible();
  await expect(dialog.getByText(/OFF_SCREEN/).first()).toBeVisible();
  const project = await download(page);
  expect(project.elements[1]).toMatchObject({ content: title, style: { fontSize: 72 } });
  expect(project.elements[2]).toMatchObject({ content: body });
});
