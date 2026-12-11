import { expect, test, type Locator, type Page } from "@playwright/test";

/** Phase 5: direct manipulation on the canvas, the layer tree, the style batch and the library. */

const inspector = (page: Page) => page.getByRole("complementary", { name: "Inspector" });
const layers = (page: Page) => page.getByRole("navigation", { name: "Layers" });
const mod = process.platform === "darwin" ? "Meta" : "Control";

type Point = { x: number; y: number };

async function centre(locator: Locator): Promise<Point> {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

const field = (page: Page, label: string) => inspector(page).getByLabel(label, { exact: true });
const numberIn = async (locator: Locator) => Number(await locator.inputValue());

/** A blank project with one rectangle, selected. Returns screen pixels per artboard pixel. */
async function blankWithRectangle(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "New" }).click();
  await page.getByRole("button", { name: "Add rectangle" }).click();
  const rect = page.getByRole("button", { name: "Select Rectangle 1" });
  const box = (await rect.boundingBox())!;
  return { rect, scale: box.width / (await numberIn(field(page, "W"))) };
}

test.describe("Canvas", () => {
  test("drags a layer, and one drag is one undo step", async ({ page }) => {
    const { rect, scale } = await blankWithRectangle(page);
    const x0 = await numberIn(field(page, "X"));
    const y0 = await numberIn(field(page, "Y"));
    const start = await centre(rect);

    // Alt turns snapping off, so the layer follows the pointer exactly.
    await page.keyboard.down("Alt");
    await drag(page, start, { x: start.x + 100, y: start.y + 50 });
    await page.keyboard.up("Alt");

    await expect
      .poll(async () => Math.abs((await numberIn(field(page, "X"))) - (x0 + 100 / scale)))
      .toBeLessThanOrEqual(1);
    await expect
      .poll(async () => Math.abs((await numberIn(field(page, "Y"))) - (y0 + 50 / scale)))
      .toBeLessThanOrEqual(1);

    await page.keyboard.press(`${mod}+z`);
    await expect(field(page, "X")).toHaveValue(String(x0));
    await expect(field(page, "Y")).toHaveValue(String(y0));
  });

  test("snaps a dragged layer to the artboard centre", async ({ page }) => {
    const { rect, scale } = await blankWithRectangle(page);
    const x0 = await numberIn(field(page, "X"));
    const start = await centre(rect);
    // Off by 3 artboard pixels, inside the snap distance: it lands back on the centre line.
    await drag(page, start, { x: start.x + 60 * scale, y: start.y });
    await drag(page, await centre(rect), { x: start.x + 3 * scale, y: start.y });
    await expect(field(page, "X")).toHaveValue(String(x0));
  });

  test("resizes from a handle, keeping the opposite edge in place", async ({ page }) => {
    const { scale } = await blankWithRectangle(page);
    const x0 = await numberIn(field(page, "X"));
    const w0 = await numberIn(field(page, "W"));
    const handle = page.locator('[data-handle="1,0"]');
    const from = await centre(handle);
    await page.keyboard.down("Alt");
    await drag(page, from, { x: from.x + 80, y: from.y });
    await page.keyboard.up("Alt");
    await expect
      .poll(async () => Math.abs((await numberIn(field(page, "W"))) - (w0 + 80 / scale)))
      .toBeLessThanOrEqual(1);
    await expect(field(page, "X")).toHaveValue(String(x0));
  });

  test("rotates from the handle; Shift snaps to 15°", async ({ page }) => {
    const { rect } = await blankWithRectangle(page);
    const middle = await centre(rect);
    const handle = page.locator('[data-handle="rotate"]');
    await page.keyboard.down("Shift");
    // From straight above the centre to straight right of it: a quarter turn clockwise.
    await drag(page, await centre(handle), { x: middle.x + 200, y: middle.y + 6 });
    await page.keyboard.up("Shift");
    await expect(field(page, "Rotate")).toHaveValue("90");
    await expect(rect).toHaveCSS("transform", /matrix\(0, 1, -1, 0, 0, 0\)|matrix\(6\.1/);
  });

  test("a marquee selects layers, which group and ungroup", async ({ page }) => {
    await blankWithRectangle(page);
    await page.getByRole("button", { name: "Add ellipse" }).click();
    const canvas = page.getByRole("region", { name: "Canvas" });
    const box = (await canvas.boundingBox())!;
    // Start below the Edit/Try switch in the canvas's corner.
    await drag(
      page,
      { x: box.x + 12, y: box.y + 48 },
      { x: box.x + box.width - 12, y: box.y + box.height - 40 },
    );
    await expect(inspector(page).getByRole("heading", { name: "2 layers" })).toBeVisible();

    await page.keyboard.press(`${mod}+g`);
    await expect(layers(page).getByRole("button", { name: /^Group 1/ })).toContainText("2 inside");
    await expect(inspector(page).getByRole("heading", { name: "Group 1" })).toBeVisible();

    await page.keyboard.press(`${mod}+Shift+g`);
    await expect(layers(page).getByRole("button", { name: /^Group 1/ })).toHaveCount(0);
    await expect(inspector(page).getByRole("heading", { name: "2 layers" })).toBeVisible();
  });

  test("aligns several layers from the inspector", async ({ page }) => {
    await blankWithRectangle(page);
    await page.getByRole("button", { name: "Add ellipse" }).click();
    await layers(page)
      .getByRole("button", { name: /^Rectangle 1/ })
      .click({ modifiers: ["Shift"] });
    await inspector(page).getByRole("button", { name: "Align left edges" }).click();
    await layers(page)
      .getByRole("button", { name: /^Rectangle 1/ })
      .click();
    const rectX = await numberIn(field(page, "X"));
    await layers(page)
      .getByRole("button", { name: /^Ellipse 1/ })
      .click();
    await expect(field(page, "X")).toHaveValue(String(rectX));
  });

  test("the layer list reorders the stack", async ({ page }) => {
    await blankWithRectangle(page);
    await page.getByRole("button", { name: "Add ellipse" }).click();
    // The top of the stack lists first.
    await expect(layers(page).getByRole("listitem").first()).toContainText("Ellipse 1");
    await layers(page)
      .getByRole("button", { name: /^Rectangle 1/ })
      .click();
    await page.getByRole("button", { name: "Bring forward" }).click();
    await expect(layers(page).getByRole("listitem").first()).toContainText("Rectangle 1");
    await page.keyboard.press(`${mod}+[`);
    await expect(layers(page).getByRole("listitem").first()).toContainText("Ellipse 1");
  });
});

test.describe("Style batch", () => {
  test("shadows, per-corner radius, border and gradient reach the canvas", async ({ page }) => {
    const { rect } = await blankWithRectangle(page);
    await inspector(page).getByRole("button", { name: "Add shadow" }).click();
    await expect(rect).toHaveCSS("box-shadow", /0px 8px 24px 0px/);

    await inspector(page).getByRole("button", { name: "Per corner" }).click();
    await field(page, "TL").fill("24");
    await expect(rect).toHaveCSS("border-radius", "24px 0px 0px");

    await field(page, "Width").fill("3");
    await inspector(page).getByLabel("Style", { exact: true }).selectOption("dashed");
    await expect(rect).toHaveCSS("border-top-style", "dashed");
    await expect(rect).toHaveCSS("border-top-width", "3px");

    await inspector(page).getByRole("button", { name: "Add gradient" }).click();
    await expect(rect).toHaveCSS("background-image", /linear-gradient/);
  });

  test("typography: font, multi-line content and alignment", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "New" }).click();
    await page.getByRole("button", { name: "Add text" }).click();
    const text = page.getByRole("button", { name: "Select Text 1" });

    await inspector(page).getByLabel("Font", { exact: true }).selectOption("serif");
    await expect(text).toHaveCSS("font-family", /serif/);
    await inspector(page).getByLabel("Content").fill("First line\nSecond line");
    await expect(text).toHaveText("First line\nSecond line");
    await expect(text).toHaveCSS("white-space", "pre-wrap");
    await inspector(page).getByLabel("Align centre").check({ force: true });
    await expect(text).toHaveCSS("text-align", "center");
  });
});

test.describe("Project library", () => {
  test("keeps every edited project on the device and switches between them", async ({ page }) => {
    await blankWithRectangle(page);
    await page.getByLabel("Open a sample project").selectOption("product-card");
    await expect(layers(page).getByRole("button", { name: /^Price badge/ })).toBeVisible();
    await page.getByRole("button", { name: "Add ellipse" }).click();

    await page.getByRole("button", { name: "Projects", exact: true }).click();
    const library = page.getByRole("complementary", { name: /Projects on this device/ });
    await expect(library.getByRole("listitem")).toHaveCount(2);
    await expect(library.getByRole("listitem").first()).toContainText("Product card");

    // The blank project comes back with its rectangle; nothing asked to replace it.
    await library.getByRole("button", { name: /^Untitled animation/ }).click();
    await expect(library).toBeHidden();
    await expect(layers(page).getByRole("listitem")).toHaveCount(1);

    // Delete asks first, and the open project can't be deleted.
    await page.getByRole("button", { name: "Projects", exact: true }).click();
    await expect(library.getByRole("button", { name: "Delete Untitled animation" })).toBeDisabled();
    page.once("dialog", (dialog) => void dialog.accept());
    await library.getByRole("button", { name: "Delete Product card" }).click();
    await expect(library.getByRole("listitem")).toHaveCount(1);

    await page.reload();
    await page.getByRole("button", { name: "Projects", exact: true }).click();
    await expect(library.getByRole("listitem")).toHaveCount(1);
    await expect(library.getByRole("listitem")).toContainText("Open");
  });

  test("an unedited sample doesn't join the library", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Open a sample project").selectOption("loading-dots");
    await page.getByRole("button", { name: "Projects", exact: true }).click();
    await expect(page.getByText("Nothing kept yet.")).toBeVisible();
  });
});
