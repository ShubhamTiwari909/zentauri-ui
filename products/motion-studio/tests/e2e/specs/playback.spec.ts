import { expect, test, type Page } from "@playwright/test";

const currentTime = (page: Page) => page.getByLabel("Current time");

test.describe("Reference playback", () => {
  test("opens on the last frame with the finished design", async ({ page }) => {
    await page.goto("/");
    await expect(currentTime(page)).toHaveText("1.60 s · f38");
    await expect(page.getByRole("slider", { name: "Playhead" })).toHaveAttribute(
      "aria-valuenow",
      "38",
    );
  });

  test("Play runs from the start and stops at the end", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await expect(currentTime(page)).toHaveText("1.60 s · f38", { timeout: 5000 });
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  });

  test("the playhead slider scrubs by frame from the keyboard", async ({ page }) => {
    await page.goto("/");
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(currentTime(page)).toHaveText("0.00 s · f0");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuenow", "2");
    await page.keyboard.press("Shift+ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuenow", "14");
    await page.keyboard.press("End");
    await expect(currentTime(page)).toHaveText("1.60 s · f38");
  });

  test("scrubbing moves the canvas: the headline is hidden at frame 0", async ({ page }) => {
    await page.goto("/");
    const headline = page.getByRole("button", { name: "Select Headline" });
    await expect(headline).toHaveCSS("opacity", "1");
    await page.getByRole("slider", { name: "Playhead" }).focus();
    await page.keyboard.press("Home");
    await expect(headline).toHaveCSS("opacity", "0");
  });

  test("Space toggles playback when focus is not on a control", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("region", { name: "Canvas" }).click({ position: { x: 12, y: 12 } });
    await page.keyboard.press("Space");
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await page.keyboard.press("Space");
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  });

  test("loop keeps playing past the end", async ({ page }) => {
    await page.goto("/");
    const loop = page.getByRole("button", { name: "Loop" });
    await loop.click();
    await expect(loop).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await page.waitForTimeout(2200);
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  });
});
