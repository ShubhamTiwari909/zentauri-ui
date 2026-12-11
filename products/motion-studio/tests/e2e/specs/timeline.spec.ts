import { expect, test, type Locator, type Page } from "@playwright/test";

const mod = process.platform === "darwin" ? "Meta" : "Control";
const inspector = (page: Page) => page.getByRole("complementary", { name: "Inspector" });
const key = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function center(locator: Locator) {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Drag with real pointer events, in steps, so pointermove handlers see the motion. */
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await page.mouse.up();
}

/** One frame of the timeline in screen pixels, measured from two keys a known distance apart. */
async function pxPerFrame(page: Page) {
  const a = await center(key(page, "Opacity keyframe at frame 6"));
  const b = await center(key(page, "Opacity keyframe at frame 23"));
  return (b.x - a.x) / 17;
}

test.describe("Timeline depth (Phase 4)", () => {
  test("a box drag selects every key inside it", async ({ page }) => {
    await page.goto("/");
    const from = await center(key(page, "Y keyframe at frame 6"));
    const to = await center(key(page, "Opacity keyframe at frame 23"));
    // Start in empty time left of and below the Y key, end past the opacity key above it. The box
    // takes both opacity keys, the Y key, and the blur track's two keys between them.
    await drag(page, { x: from.x - 12, y: from.y + 10 }, { x: to.x + 12, y: to.y - 10 });
    await expect(
      inspector(page).getByRole("heading", { name: "Keyframes · 5 selected" }),
    ).toBeVisible();
  });

  test("dragging one selected key moves them all, and undo puts them back", async ({ page }) => {
    await page.goto("/");
    await key(page, "Opacity keyframe at frame 6").click();
    await key(page, "Y keyframe at frame 6").click({ modifiers: ["Shift"] });
    await expect(
      inspector(page).getByRole("heading", { name: "Keyframes · 2 selected" }),
    ).toBeVisible();

    // Snapping off, so the move is exactly the drag.
    await page.getByRole("button", { name: "Snapping" }).click();
    const frame = await pxPerFrame(page);
    const start = await center(key(page, "Opacity keyframe at frame 6"));
    await drag(page, start, { x: start.x + frame * 4, y: start.y });
    await expect(key(page, "Opacity keyframe at frame 10")).toBeVisible();
    await expect(key(page, "Y keyframe at frame 10")).toBeVisible();

    await page.keyboard.press(`${mod}+z`);
    await expect(key(page, "Opacity keyframe at frame 6")).toBeVisible();
    await expect(key(page, "Y keyframe at frame 6")).toBeVisible();
  });

  test("a dragged key snaps to the playhead", async ({ page }) => {
    await page.goto("/");
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowRight");

    const frame = await pxPerFrame(page);
    const start = await center(key(page, "Y keyframe at frame 6"));
    // Release a little past frame 9; with snapping on it lands on the playhead's frame 9.
    await drag(page, start, { x: start.x + frame * 3.2, y: start.y });
    await expect(key(page, "Y keyframe at frame 9")).toBeVisible();
  });

  test("copy keys from one layer and paste them onto another at the playhead", async ({ page }) => {
    await page.goto("/");
    await key(page, "Y keyframe at frame 6").click();
    await key(page, "Y keyframe at frame 25").click({ modifiers: ["Shift"] });
    await page.keyboard.press(`${mod}+c`);

    await page
      .getByRole("navigation", { name: "Layers" })
      .getByRole("button", { name: /^Eyebrow/ })
      .click();
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    await page.keyboard.press(`${mod}+v`);

    await expect(
      inspector(page).getByRole("heading", { name: "Animation · 2 tracks" }),
    ).toBeVisible();
    await expect(
      inspector(page).getByRole("heading", { name: "Keyframes · 2 selected" }),
    ).toBeVisible();
  });

  test("markers: add with M, rename, move with the keyboard flow, delete", async ({ page }) => {
    await page.goto("/");
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.press("m");

    const marker = page.getByRole("button", { name: "Marker Marker 1 at frame 12" });
    await expect(marker).toBeVisible();
    await marker.dblclick();
    await page.getByLabel("Marker name").fill("Headline in");
    await page.keyboard.press("Enter");
    const renamed = page.getByRole("button", { name: "Marker Headline in at frame 12" });
    await expect(renamed).toBeVisible();

    // Exports carry markers as labels.
    await page.getByRole("button", { name: "Export" }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await panel.getByLabel("Vanilla", { exact: true }).check({ force: true });
    await panel.getByLabel("CSS", { exact: true }).check({ force: true });
    await panel.getByLabel(/^GSAP/).check({ force: true });
    await panel.getByLabel("JavaScript", { exact: true }).check({ force: true });
    await expect(panel.getByRole("tabpanel")).toContainText(
      'timeline.addLabel("Headline in", 0.5);',
    );
    await page.keyboard.press("Escape");

    await renamed.click();
    await page.keyboard.press("Delete");
    await expect(renamed).toBeHidden();
  });

  test("the graph editor shapes the ease by drag and by keyboard", async ({ page }) => {
    await page.goto("/");
    await key(page, "Opacity keyframe at frame 6").click();
    const ease = inspector(page).getByLabel("Ease", { exact: true });
    await expect(ease).toHaveValue("easeOut");

    const handle = inspector(page).getByRole("button", { name: /Control point 1/ });
    const at = await center(handle);
    await drag(page, at, { x: at.x + 30, y: at.y - 40 });
    await expect(ease).toHaveValue("custom");

    const before = await handle.getAttribute("aria-label");
    await handle.focus();
    await page.keyboard.press("ArrowUp");
    await expect(handle).not.toHaveAttribute("aria-label", before!);

    // The canvas plays the new curve: the headline is part-way in at frame 12.
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowRight");
    const opacity = Number(
      await page
        .getByRole("button", { name: "Select Headline" })
        .evaluate((el) => getComputedStyle(el).opacity),
    );
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThan(1);
  });

  test("a schema v1 file opens and gains markers", async ({ page }) => {
    await page.goto("/");
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Open" }).click();
    await (
      await chooser
    ).setFiles({
      name: "old.motionstudio.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({
          schemaVersion: 1,
          project: { name: "Old file", width: 800, height: 600 },
          elements: [
            { id: "box", name: "Box", type: "rect", frame: { x: 0, y: 0, width: 40, height: 40 } },
          ],
          timelines: [
            {
              id: "main",
              name: "Main",
              trigger: { type: "load" },
              tracks: [
                {
                  id: "box-x",
                  target: "box",
                  property: "x",
                  keyframes: [
                    { t: 0, v: 0 },
                    { t: 500, v: 80 },
                  ],
                },
              ],
            },
          ],
        }),
      ),
    });
    await expect(
      page.getByRole("navigation", { name: "Layers" }).getByRole("button", { name: /^Box/ }),
    ).toBeVisible();
    await page.keyboard.press("m");
    await expect(page.getByRole("button", { name: /^Marker Marker 1/ })).toBeVisible();
  });
});
