import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";
import fixture from "../../../examples/media-fixtures/slider.motionstudio.json" with { type: "json" };
test.describe.configure({ timeout: 90000 });
for (const colorScheme of ["light", "dark"] as const)
  test("render offline frames and cancel safely · " + colorScheme, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    const opening = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Open", exact: true }).click();
    await (
      await opening
    ).setFiles({
      name: "slider.motionstudio.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await page.getByRole("button", { name: "Export", exact: true }).click();
    const button = page.getByRole("button", { name: "Media", exact: true });
    await button.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Local media export" });
    await expect(dialog.getByText(/60 frames/)).toBeVisible();
    const video = dialog.locator('input[type=file]');
    await video.setInputFiles({
      name: "invalid.webm",
      mimeType: "video/webm",
      buffer: Buffer.from("<html>invalid video</html>"),
    });
    await dialog.getByText("Render ZIP").click();
    await expect(dialog.getByText("Invalid WebM header.")).toBeVisible();
    await video.setInputFiles([]);
    // Cancel at the first progress update, even if the whole short render would
    // finish between Playwright round trips on a busy CI host.
    await dialog.evaluate((node) => {
      const observer = new MutationObserver(() => {
        const cancel = Array.from(node.querySelectorAll("button")).find(
          (b) => b.textContent === "Cancel render",
        );
        if (cancel && node.querySelector("img")) {
          observer.disconnect();
          cancel.click();
        }
      });
      observer.observe(node, { childList: true, subtree: true });
    });
    await dialog.getByText("Render ZIP").click();
    await expect(dialog.getByText("Render cancelled.")).toBeVisible();
    const shape = dialog.getByLabel("Aspect");
    await shape.focus();
    await shape.press("3");
    await expect(shape).toHaveValue("360x640");
    if (colorScheme === "light") await shape.selectOption("640x360");
    await dialog.getByText(/Accept 2 suggested/).click();
    await dialog.getByLabel(/Caption cues/).fill("0-1000 First\n1000-2000 Second");
    const download = page.waitForEvent("download", { timeout: 30000 });
    await dialog.getByText("Render ZIP").click();
    const files = unzipSync(await readFile(await (await download).path()));
    expect(Object.keys(files).filter((k) => k.endsWith(".png"))).toHaveLength(60);
    const manifest = JSON.parse(strFromU8(files["manifest.json"]!));
    expect(manifest.times[30]).toBe(1000);
    expect(manifest.sidecar.beats).toEqual([500, 1500]);
    expect(files["mix.wav"]!.length).toBe(192044);
    expect(strFromU8(files["captions.vtt"]!)).toContain("Second");
    const png = Buffer.from(files["000030.png"]!).toString("base64");
    const pixel = await page.evaluate(async (png) => {
      const image = new Image();
      image.src = "data:image/png;base64," + png;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      return [
        image.width,
        image.height,
        ...ctx.getImageData(image.width / 2, image.height / 2, 1, 1).data,
      ];
    }, png);
    expect(pixel).toEqual([
      ...(colorScheme === "light" ? [640, 360] : [360, 640]),
      255,
      68,
      0,
      255,
    ]);
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
  });
