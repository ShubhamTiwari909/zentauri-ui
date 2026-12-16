import { SCHEMA_VERSION } from "@motion-studio/core";
import { expect, test, type Page } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { readFile } from "node:fs/promises";

const inspector = (page: Page) => page.getByRole("complementary", { name: "Inspector" });
const layers = (page: Page) => page.getByRole("navigation", { name: "Layers" });
const mod = process.platform === "darwin" ? "Meta" : "Control";

/** Build an animation from a blank project: the Phase 2 exit flow. */
async function buildBouncingBox(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "New" }).click();
  await expect(page.getByText("Empty artboard.")).toBeVisible();

  await page.getByRole("button", { name: "Add rectangle" }).click();
  await expect(inspector(page).getByRole("heading", { name: "Rectangle 1" })).toBeVisible();

  // Animating a property adds two keys and selects the second, ready to change.
  await inspector(page).getByLabel("Animate").selectOption("x");
  await expect(inspector(page).getByRole("heading", { name: "Keyframe · X" })).toBeVisible();
  await inspector(page).getByLabel("Value").fill("400");
  await inspector(page).getByLabel("Value").blur();
}

test.describe("Editing", () => {
  test("builds an animation from a blank project", async ({ page }) => {
    await buildBouncingBox(page);
    await expect(layers(page).getByRole("listitem")).toHaveCount(1);
    await expect(page.getByRole("button", { name: /X keyframe at frame/ })).toHaveCount(2);
    await expect(page.getByRole("status", { name: "Save status" })).toHaveText(
      "Autosaved · not in a file",
    );

    // The canvas follows: at the second key the rectangle sits 400 px right.
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("End");
    await expect(page.getByRole("button", { name: "Select Rectangle 1" })).toHaveCSS(
      "transform",
      "matrix(1, 0, 0, 1, 400, 0)",
    );
  });

  test("undo and redo step through edits; one typing burst is one step", async ({ page }) => {
    await buildBouncingBox(page);
    await page.keyboard.press(`${mod}+z`);
    await expect(inspector(page).getByLabel("Value")).toHaveValue("0");
    await page.keyboard.press(`${mod}+Shift+z`);
    await expect(inspector(page).getByLabel("Value")).toHaveValue("400");
    await page.getByRole("button", { name: "Undo" }).click();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("button", { name: /X keyframe/ })).toHaveCount(0);
  });

  test("keys can be added at the playhead, changed and deleted", async ({ page }) => {
    await buildBouncingBox(page);
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");

    // The Add key control appears on hover or focus of the track row.
    await page.getByRole("button", { name: "Add X keyframe at the playhead" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: /X keyframe at frame/ })).toHaveCount(3);

    await inspector(page).getByLabel("Ease", { exact: true }).selectOption("easeOut");
    await expect(inspector(page).getByLabel("Ease", { exact: true })).toHaveValue("easeOut");

    await page.getByRole("button", { name: "Delete keyframe" }).click();
    await expect(page.getByRole("button", { name: /X keyframe at frame/ })).toHaveCount(2);
  });

  test("layers can be duplicated and deleted from the keyboard", async ({ page }) => {
    await buildBouncingBox(page);
    await page.getByRole("button", { name: "Select Rectangle 1" }).click();
    await page.keyboard.press(`${mod}+d`);
    await expect(layers(page).getByRole("listitem")).toHaveCount(2);
    await expect(page.getByRole("button", { name: /X keyframe at frame/ })).toHaveCount(4);
    await page.keyboard.press("Delete");
    await expect(layers(page).getByRole("listitem")).toHaveCount(1);
  });

  test("the project survives a reload through autosave", async ({ page }) => {
    await buildBouncingBox(page);
    await expect(page.getByRole("status", { name: "Save status" })).toHaveText(
      "Autosaved · not in a file",
    );
    await page.reload();
    await expect(layers(page).getByRole("button", { name: /^Rectangle 1/ })).toBeVisible();
  });

  test("saves to a file and opens it again", async ({ page }) => {
    await buildBouncingBox(page);
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("untitled.motionstudio.json");
    const saved = JSON.parse(await readFile((await download.path())!, "utf8"));
    expect(saved.schemaVersion).toBe(SCHEMA_VERSION);
    expect(saved.elements[0].id).toBe("rect-1");
    await expect(page.getByRole("status", { name: "Save status" })).toHaveText("Saved to file");

    await page.getByRole("button", { name: "New" }).click();
    await expect(layers(page).getByRole("listitem")).toHaveCount(0);

    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Open" }).click();
    await (
      await chooser
    ).setFiles({
      name: "bounce.motionstudio.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(saved)),
    });
    await expect(layers(page).getByRole("listitem")).toHaveCount(1);
    await expect(page.getByText("bounce.motionstudio.json")).toBeVisible();
  });

  test("a broken file is refused with a reason", async ({ page }) => {
    await page.goto("/");
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Open" }).click();
    await (
      await chooser
    ).setFiles({
      name: "future.motionstudio.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1 })),
    });
    await expect(page.getByRole("alert")).toContainText("newer than this editor supports");
  });
});

test.describe("Preview engines and export", () => {
  test("GSAP previews the same motion as the reference", async ({ page }) => {
    await page.goto("/");
    const headline = page.getByRole("button", { name: "Select Headline" });
    await page.getByLabel("GSAP").check({ force: true });
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(headline).toHaveCSS("opacity", "0");
    await page.keyboard.press("End");
    await expect(headline).toHaveCSS("opacity", "1");

    // Back to the reference: GSAP hands the node back and React's values apply again.
    await page.getByLabel("Reference").check({ force: true });
    await page.keyboard.press("Home");
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(headline).toHaveCSS("opacity", "0");
  });

  test("export policy removes stale downloads and follows keyboard changes", async ({ page }) => {
    await page.goto("/");
    const opener = page.getByRole("button", { name: "Export", exact: true });
    await opener.click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    const constraint = panel.getByRole("checkbox", { name: "Require no JavaScript" });
    const zip = panel.getByRole("button", { name: /Download ZIP/ });
    await expect(zip).toBeEnabled();
    await constraint.focus();
    await page.keyboard.press("Space");
    await expect(panel).toContainText("Export blocked");
    await expect(zip).toBeDisabled();
    await expect(panel.getByRole("tab")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Copy" })).toHaveCount(0);
    await panel.getByText("CSS keyframes", { exact: true }).click();
    await expect(panel).toContainText("Runs without JavaScript");
    await expect(zip).toBeEnabled();
    await panel.getByText("React", { exact: true }).click();
    await expect(zip).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
  });

  test("a blocked CSS interaction links back to the trigger at minimum editor width", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.goto("/");
    await page.getByLabel("Open a sample project").selectOption("scroll-story");
    const opener = page.getByRole("button", { name: "Export", exact: true });
    await opener.click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await panel.getByText("CSS keyframes", { exact: true }).click();
    await panel.getByRole("checkbox", { name: "Require no JavaScript" }).check();
    const jump = panel.getByRole("button", { name: /Show layer/ });
    await expect(jump).toBeInViewport();
    await jump.click();
    await expect(panel).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test("the export panel shows formatted files to copy or download", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Export" }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel.getByRole("tab", { name: "animation.js" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(panel.getByRole("tabpanel")).toContainText('import { gsap } from "gsap";');
    await expect(panel).toContainText("JavaScript required");

    await panel.getByRole("tab", { name: "index.html" }).click();
    await expect(panel.getByRole("tabpanel")).toContainText('data-ms-id="headline"');

    const download = page.waitForEvent("download");
    await panel.getByRole("button", { name: "Download", exact: true }).click();
    expect((await download).suggestedFilename()).toBe("index.html");

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });
});

test.describe("Phase 3: Motion, React, images and samples", () => {
  test("Motion previews the same motion as the reference", async ({ page }) => {
    await page.goto("/");
    const headline = page.getByRole("button", { name: "Select Headline" });
    await page.getByLabel("Motion").check({ force: true });
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(headline).toHaveCSS("opacity", "0");
    await page.keyboard.press("End");
    await expect(headline).toHaveCSS("opacity", "1");

    // Play through to the end on Motion, then hand back to the reference.
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect(page.getByLabel("Current time")).toHaveText("1.60 s · f38", { timeout: 5000 });
    await page.getByLabel("Reference").check({ force: true });
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(headline).toHaveCSS("opacity", "0");
  });

  test("exports React + Motion with its install command, and remembers the choice", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Export" }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await panel.getByLabel("React").check({ force: true });
    await panel.getByLabel(/^Motion/).check({ force: true });
    await expect(panel.getByRole("tab", { name: "src/HeroEntrance.jsx" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(panel.getByRole("tabpanel")).toContainText(
      'import { useAnimate } from "motion/react";',
    );
    await expect(panel).toContainText("npm install motion@15.0.1");

    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Export" }).click();
    await expect(panel.getByLabel("React")).toBeChecked();
  });

  test("exports Astro + Tailwind + TypeScript as a ZIP of a runnable project", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Export" }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await panel.getByLabel("Astro").check({ force: true });
    await panel.getByLabel("Tailwind v4").check({ force: true });
    await panel.getByLabel("TypeScript").check({ force: true });
    await expect(panel.getByRole("heading")).toContainText("hero-entrance-astro-tailwind-gsap-ts/");

    // The animation module leads; the file tree holds the rest of the project.
    await expect(panel.getByRole("tab", { name: "src/scripts/hero-entrance.ts" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(panel.getByRole("tabpanel")).toContainText(
      "export let timeline!: gsap.core.Timeline;",
    );
    await panel.getByRole("tab", { name: "src/components/HeroEntrance.astro" }).click();
    await expect(panel.getByRole("tabpanel")).toContainText("[font-family:ui-sans-serif");

    const download = page.waitForEvent("download");
    await panel.getByRole("button", { name: /Download ZIP/ }).click();
    const zip = await download;
    expect(zip.suggestedFilename()).toBe("hero-entrance-astro-tailwind-gsap-ts.zip");
    const files = unzipSync(await readFile((await zip.path())!));
    const root = "hero-entrance-astro-tailwind-gsap-ts/";
    expect(Object.keys(files)).toContain(`${root}src/pages/index.astro`);
    const pkg = JSON.parse(strFromU8(files[`${root}package.json`]!));
    expect(pkg.scripts.build).toBe("tsc --noEmit && astro build");
    expect(pkg.dependencies.gsap).toBe("3.15.1");

    // The choices are remembered.
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Export" }).click();
    await expect(panel.getByLabel("TypeScript")).toBeChecked();
  });

  test("adds an image layer with alt text from the file name", async ({ page }) => {
    await page.goto("/");
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Add image" }).click();
    // A 2 × 1 PNG.
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGP4z8DwHwQZGAAAKOoE/HqBKOMAAAAASUVORK5CYII=",
      "base64",
    );
    await (
      await chooser
    ).setFiles({ name: "mountain-view.png", mimeType: "image/png", buffer: png });
    await expect(inspector(page).getByRole("heading", { name: "mountain view" })).toBeVisible();
    await expect(inspector(page).getByLabel("Alt")).toHaveValue("mountain view");
    await expect(page.getByRole("button", { name: "Select mountain view" })).toBeVisible();
  });

  test("opens each sample project", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Open a sample project").selectOption("product-card");
    await expect(layers(page).getByRole("button", { name: /^Price badge/ })).toBeVisible();
    await page.getByLabel("Open a sample project").selectOption("loading-dots");
    await expect(layers(page).getByRole("listitem")).toHaveCount(5);
    await expect(page.getByText("loading-dots.motionstudio.json")).toBeVisible();
  });
});
