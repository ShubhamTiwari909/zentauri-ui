import { expect, test } from "@playwright/test";
import { bakeSimulation, createSimulation, ProjectSchema, sampleTrack } from "@motion-studio/core";
import { exportProject } from "@motion-studio/exporters";
import { vanilla } from "../support/inspection";

for (const colorScheme of ["light", "dark"] as const)
  test("review, reroll and undo at 1024 · " + colorScheme, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Procedural motion" });
    await trigger.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Procedural motion" });
    const slider = dialog.getByRole("slider");
    await dialog.getByText("Play preview").click();
    await expect(slider).not.toHaveValue("0");
    await dialog.getByText("Pause preview").click();
    await slider.press("End");
    const dot = dialog.locator("circle").first();
    for (const t of [750, 0, 750]) {
      await slider.fill(String(t));
      expect(Number(await dot.getAttribute("cx"))).toBeCloseTo(t / 10, 6);
    }
    const kind = dialog.getByLabel("Motion", { exact: true });
    await kind.focus();
    await kind.press("o");
    await expect(kind).toHaveValue("orbit");
    await expect(dialog.locator("circle")).toHaveCount(30);
    await dialog.getByLabel("Radius").fill("160");
    expect(Number(await dot.getAttribute("cx"))).toBeGreaterThan(150);
    const original = await dot.getAttribute("cx");
    await dialog.getByText("Reroll").click();
    expect(await dot.getAttribute("cx")).not.toBe(original);
    const budget = dialog.getByLabel("Key budget");
    await budget.fill("30");
    await dialog.getByText("Review bake").click();
    await expect(dialog.getByRole("alert")).toContainText("budget");
    await budget.fill("20000");
    await dialog.getByText("Review bake").click();
    await expect(dialog.getByText(/30 layers ·/)).toBeVisible();
    await dialog.getByText("Apply bake").click();
    await expect(trigger).toBeFocused();
    const baked = page.locator('[data-canvas-id^="motion1-"]');
    await expect(baked).toHaveCount(30);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(baked).toHaveCount(0);
  });
for (const kind of ["bounce", "confetti"] as const)
  test("seek a real standalone bake · " + kind, async ({ page }) => {
    const spec = {
      version: 1,
      seed: 42,
      kind,
      durationMs: 1500,
      count: kind === "bounce" ? 1 : 6,
      spawnMs: 120,
    } as const;
    const sim = createSimulation(spec);
    const { timeline, elements } = bakeSimulation({ op: "bakeSimulation", spec, origin: [40, 40] });
    const project = ProjectSchema.parse({
      schemaVersion: 11,
      project: { name: "Baked", width: 640, height: 400 },
      timelines: [timeline],
      elements,
    });
    const files = exportProject(project, vanilla).files;
    await page.route("https://bake.test/**", (route) => {
      const f = files.find((f) => f.path === new URL(route.request().url()).pathname.slice(1));
      return f
        ? route.fulfill({
            body: f.contents,
            contentType: f.path.endsWith(".js")
              ? "text/javascript"
              : f.path.endsWith(".css")
                ? "text/css"
                : "text/html",
          })
        : route.abort();
    });
    await page.goto("https://bake.test/index.html");
    for (const t of [0, 500, 707.10678, 750, 1500, 750, 43, 920]) {
      const values = await page.evaluate(async (ms) => {
        const url = "./animation.js";
        const { timeline } = await import(url);
        timeline.pause();
        timeline.seek(ms);
        await new Promise(requestAnimationFrame);
        return Array.from(document.querySelectorAll("[data-ms-id]"), (el) => {
          const style = getComputedStyle(el);
          const [x, y] = style.translate.split(" ").map((v) => parseFloat(v));
          return { x: x || 0, y: y || 0, opacity: Number(style.opacity) };
        });
      }, t);
      expect(values.length).toBe(spec.count);
      sim.sample(t).forEach((p, i) => {
        const actual = values[i]!;
        expect(Math.hypot(actual.x - p.x, actual.y - p.y)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(actual.opacity - p.opacity)).toBeLessThanOrEqual(0.01);
        expect(
          Number(
            sampleTrack(
              timeline.tracks.find((k) => k.target === elements[i]!.id && k.property === "x")!,
              t,
            ),
          ),
        ).toBeCloseTo(actual.x, 1);
      });
    }
    if (kind === "confetti") {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload();
      await expect(page.locator("[data-ms-id]").first()).toHaveCSS("opacity", "0");
    }
  });

test("cancel an in-flight review before the worker loads", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Procedural motion", { exact: true }).click();
  let resume!: () => void;
  const hold = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route("**/bake.worker.ts*", async (route) => {
    await hold;
    await route.continue();
  });
  const d = page.getByRole("dialog");
  try {
    await d.getByText("Review bake").click();
    await d.getByText("Cancel bake").click();
    await expect(d.getByText("Apply bake")).toBeDisabled();
  } finally {
    resume();
  }
  await d.getByText("Close").click();
  await expect(page.locator('[data-canvas-id^="motion1-"]')).toHaveCount(0);
});
