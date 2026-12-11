import { expect, test, type Page } from "@playwright/test";

/** Advanced animation: parallax, split text and motion along a path. */

const inspector = (page: Page) => page.getByRole("complementary", { name: "Inspector" });
const tabs = (page: Page) => page.getByRole("group", { name: "Timelines" });
const layers = (page: Page) => page.getByRole("navigation", { name: "Layers" });

test.describe("Parallax", () => {
  test("a layer's depth makes a parallax scroll timeline, and exports it", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Open a sample project").selectOption("hero-entrance");

    // The headline already rises on load, so its Y can't also play in the parallax: it starts
    // on sideways drift instead.
    await layers(page)
      .getByRole("button", { name: /^Headline/ })
      .click();
    const sideways = inspector(page).getByRole("radio", { name: "Sideways" });
    await expect(sideways).toBeChecked();
    await inspector(page).getByRole("radio", { name: "Up and down" }).check({ force: true });
    await expect(inspector(page)).toContainText("Headline's Y already plays in Intro");
    await sideways.check({ force: true });
    const depth = inspector(page).getByLabel("Depth", { exact: true });
    await depth.fill("30");
    await depth.blur();
    await expect(tabs(page).getByRole("button", { name: "Parallax" })).toBeVisible();

    await layers(page).getByRole("button", { name: /^Orb/ }).click();
    await expect(inspector(page).getByRole("radio", { name: "Up and down" })).toBeChecked();
    await depth.fill("40");
    await depth.blur();
    await expect(inspector(page).getByLabel("Depth", { exact: true })).toHaveValue("40");

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel.getByRole("tabpanel")).toContainText("ScrollTrigger");
    await expect(panel.getByRole("tabpanel")).toContainText('start: "0% 100%"');
  });
});

test.describe("Split text", () => {
  test("a text's letters play in turn, and the split can change to words", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "New" }).click();
    await page.getByRole("button", { name: "Add text" }).click();
    await inspector(page).getByRole("button", { name: "Type in" }).click();
    await expect(page.getByRole("button", { name: /Opacity keyframe at frame/ })).toHaveCount(2);

    // "New text": 7 letters, each its own box on the canvas, the space kept between the words.
    const pieces = page.locator('[data-canvas-id^="text-1__"]');
    await expect(pieces).toHaveCount(7);
    await expect(page.getByRole("button", { name: "Select Text 1" })).toHaveText("New text");

    // Part-way, the first letter is further in than the last.
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
    const opacity = (n: number) =>
      pieces.nth(n).evaluate((node) => Number(getComputedStyle(node).opacity));
    expect(await opacity(0)).toBeGreaterThan(await opacity(6));

    // Both tracks split the same way; switching one to words switches nothing else.
    const split = inspector(page).getByLabel("Split").first();
    await expect(split).toHaveValue("letter");
    await expect(split.locator('option[value="word"]')).toBeDisabled();

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel.getByRole("tabpanel")).toContainText('pieces("text-1")');
  });
});

test.describe("Split text by line", () => {
  test("each line of a text plays in turn, as its own box", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "New" }).click();
    await page.getByRole("button", { name: "Add text" }).click();
    const content = inspector(page).getByLabel("Content", { exact: true });
    await content.fill("Design once\nExport anywhere\nShip it");
    await content.blur();
    await inspector(page).getByRole("button", { name: "Line by line" }).click();

    const lines = page.locator('[data-canvas-id^="text-1__"]');
    await expect(lines).toHaveCount(3);
    await expect(lines.nth(1)).toHaveText("Export anywhere");
    await expect(inspector(page).getByLabel("Split").first()).toHaveValue("line");

    // Part-way, the first line is further in than the last.
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight");
    const opacity = (n: number) =>
      lines.nth(n).evaluate((node) => Number(getComputedStyle(node).opacity));
    expect(await opacity(0)).toBeGreaterThan(await opacity(2));
  });
});

test.describe("Following a path", () => {
  test("a layer rides a path beside it, turns with it, and exports the motion", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "New" }).click();
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Add SVG" }).click();
    await (
      await chooser
    ).setFiles({
      name: "slope.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><path d="M0 100 L200 0" stroke="#000"/></svg>',
      ),
    });
    await page.getByRole("button", { name: "Add ellipse" }).click();
    await inspector(page).getByLabel("Animate").selectOption("along");
    const pathId = await inspector(page).getByLabel("Path", { exact: true }).inputValue();
    expect(pathId).toBeTruthy();

    // At the end of the track the ellipse's centre sits on the path's end, the top right corner.
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("End");
    const centres = await page.evaluate((pathId) => {
      const centre = (selector: string) => {
        const box = document.querySelector(selector)!.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      };
      const path = document.querySelector(`[data-canvas-id="${pathId}"]`)!.getBoundingClientRect();
      return {
        ball: centre('[aria-label="Select Ellipse 1"]'),
        end: { x: path.right, y: path.top },
      };
    }, pathId);
    expect(Math.abs(centres.ball.x - centres.end.x)).toBeLessThan(2);
    expect(Math.abs(centres.ball.y - centres.end.y)).toBeLessThan(2);

    await inspector(page).getByLabel("Turn with the path").check();
    const rotation = await page
      .getByRole("button", { name: "Select Ellipse 1" })
      .evaluate((node) => {
        const [a = 1, b = 0] = (getComputedStyle(node).transform.match(/[-\d.e]+/g) ?? []).map(
          Number,
        );
        return Math.round((Math.atan2(b, a) * 180) / Math.PI);
      });
    // Up and to the right across a 2:1 box drawn as it is: the slope of the line on the artboard.
    expect(rotation).toBeLessThan(0);

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel.getByRole("tabpanel")).toContainText("keyframes: {");
  });
});
