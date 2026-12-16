import { expect, test } from "@playwright/test";
import { expandRecipe, timelineDuration } from "@motion-studio/core";
import { analyzeExport, exportProject, EXPORT_TARGETS } from "@motion-studio/exporters";
import { RECIPES, recipeExample, recipeInspector } from "@motion-studio/fixtures";

test("every output decision agrees with the recipe index", () => {
  const inspect = recipeInspector(EXPORT_TARGETS, analyzeExport);
  for (const recipe of RECIPES) {
    const { project, bindings } = recipeExample(recipe);
    const result = expandRecipe(project, recipe, { bindings });
    if (!result.ok) throw Error(recipe.id);
    const info = inspect(recipe);
    for (const target of EXPORT_TARGETS) {
      const report = analyzeExport(result.project, target);
      expect(info.supportedOutputs.includes(report.targetId)).toBe(report.decision !== "block");
      expect(info.reviewOutputs.includes(report.targetId)).toBe(report.decision === "review");
    }
  }
});

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(
    "render every recipe in a real WAAPI export · " + reducedMotion,
    async ({ page }, testInfo) => {
      test.setTimeout(120000);
      await page.emulateMedia({ reducedMotion });
      await page.setViewportSize({ width: 600, height: 300 });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const tiles: { name: string; src: string }[] = [];
      let files: { path: string; contents: string }[] = [];
      await page.route("https://recipe.test/**", (route) => {
        const file = files.find((f) => f.path === new URL(route.request().url()).pathname.slice(1));
        return file
          ? route.fulfill({
              body: file.contents,
              contentType: file.path.endsWith(".js")
                ? "text/javascript"
                : file.path.endsWith(".css")
                  ? "text/css"
                  : "text/html",
            })
          : route.abort();
      });
      for (const r of RECIPES) {
        const { project, bindings } = recipeExample(r);
        const result = expandRecipe(project, r, { bindings });
        if (!result.ok) throw Error(r.id);
        const duration = timelineDuration(result.project.timelines[0]!, result.project);
        files = exportProject(result.project, {
          framework: "vanilla",
          engine: "waapi",
          styling: "css",
          language: "js",
        }).files;
        await page.goto("https://recipe.test/index.html");
        await expect(page.locator('[data-ms-id="item-1"]')).toBeAttached();
        const stage = page.locator("[data-ms-stage]");
        await stage.scrollIntoViewIfNeeded();
        const running = await page.evaluate(async (time) => {
          const animations = document.getAnimations();
          await Promise.all(animations.map((a) => a.ready));
          const count = animations.filter((a) => a.playState === "running").length;
          if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
            for (const a of animations) {
              a.pause();
              a.currentTime = time;
            }
          return count;
        }, duration * 0.4);
        if (reducedMotion === "reduce") expect(running, r.name).toBe(0);
        expect(errors, r.name).toEqual([]);
        tiles.push({
          name: r.name,
          src: "data:image/png;base64," + (await stage.screenshot()).toString("base64"),
        });
      }
      await page.setViewportSize({ width: 1000, height: 1200 });
      await page.setContent(
        '<body style="margin:0;display:grid;grid-template-columns:repeat(5,1fr);font:14px sans-serif;text-align:center"></body>',
      );
      await page.evaluate(async (entries) => {
        for (const { name, src } of entries) {
          const tile = document.createElement("div");
          const img = new Image(200, 100);
          img.src = src;
          img.style.display = "block";
          tile.append(img, name);
          document.body.append(tile);
          await img.decode();
        }
      }, tiles);
      const path = testInfo.outputPath("sheet-" + reducedMotion + ".png");
      await page.screenshot({ path });
      await testInfo.attach("Recipe sheet", { path, contentType: "image/png" });
    },
  );
}

test("filter by intent, adjust stagger and explain incompatible slots", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("New").click();
  for (let i = 0; i < 3; i++) await button("Add rectangle").click();
  await button("Browse recipes").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText(/^Bind card/).click();
  for (const box of await dialog
    .locator("details")
    .filter({ hasText: "Bind card" })
    .getByRole("checkbox")
    .all())
    await box.check();
  await expect(dialog).toContainText("/ 760 ms");
  await dialog.getByLabel("Spacing (ms)", { exact: true }).fill("120");
  await expect(dialog).toContainText("/ 840 ms");
  await dialog.getByRole("searchbox").fill("calm dashboard entrance");
  await expect(dialog.getByRole("button", { name: /Card reveal/ })).toBeVisible();
  await dialog.getByRole("button", { name: /Blur rise/ }).click();
  await expect(dialog).toContainText("blur, y, opacity");
  await expect(dialog).toContainText("/ 760 ms");
  await dialog.getByRole("searchbox").fill("Stroke draw");
  await dialog.getByRole("button", { name: /Stroke draw/ }).click();
  await expect(dialog.getByRole("alert")).toContainText("Choose path");
  await expect(button("Apply recipe")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(button("Browse recipes")).toBeFocused();
});

test("switch from text to a stroked path, apply and undo once", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const { project } = recipeExample(RECIPES.find((r) => r.id === "studio/stroke-draw")!);
  project.elements = project.elements.slice(0, 1);
  project.elements.push({
    ...recipeExample(RECIPES[2]!).project.elements[0]!,
    id: "title",
    name: "Headline",
  });
  const chooser = page.waitForEvent("filechooser");
  await button("Open").click();
  await (
    await chooser
  ).setFiles({
    name: "paths.motionstudio.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(project)),
  });
  await page
    .getByRole("navigation", { name: "Layers" })
    .getByRole("button", { name: /^Headline/ })
    .click();
  await button("Browse recipes").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("searchbox").fill("Stroke draw");
  await dialog.getByRole("button", { name: /Stroke draw/ }).click();
  await expect(dialog.getByRole("alert")).toContainText("Choose path");
  await dialog.getByText(/^Bind item/).click();
  await dialog.getByRole("checkbox", { name: "Headline" }).uncheck();
  await dialog.getByRole("checkbox", { name: "item-1" }).check();
  await expect(dialog).toContainText("/ 900 ms");
  await button("Apply recipe").click();
  const keys = page.getByRole("button", { name: /Draw keyframe at frame/i });
  await expect(keys).toHaveCount(2);
  await page.keyboard.press((process.platform === "darwin" ? "Meta" : "Control") + "+z");
  await expect(keys).toHaveCount(0);
});
