import { expect, test, type Page } from "@playwright/test";

/**
 * Arranging layers: stacking order, the right-click menu, aligning to the artboard, locking and
 * hiding; springs.
 */

const inspector = (page: Page) => page.getByRole("complementary", { name: "Inspector" });
const layers = (page: Page) => page.getByRole("navigation", { name: "Layers" });
const field = (page: Page, label: string) => inspector(page).getByLabel(label, { exact: true });
const menu = (page: Page) => page.getByRole("menu");
const firstRow = (page: Page) => layers(page).getByRole("listitem").first();

/** A blank project with a rectangle and an ellipse over it. */
async function twoShapes(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "New" }).click();
  await page.getByRole("button", { name: "Add rectangle" }).click();
  await page.getByRole("button", { name: "Add ellipse" }).click();
  // The top of the stack lists first.
  await expect(firstRow(page)).toContainText("Ellipse 1");
}

test.describe("Arranging layers", () => {
  test("a layer moves into a group, by dragging or from the menu, and back out", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByLabel("Open a sample project").selectOption("hero-entrance");
    const row = (name: string) =>
      layers(page).getByRole("button", { name: new RegExp(`^${name}`) });
    await row("Headline").click();
    await row("Call to action").click({ modifiers: ["Shift"] });
    await page.keyboard.press("ControlOrMeta+g");
    await expect(row("Group 1")).toContainText("2 inside");

    // Dragged onto the middle of the group's row, the orb goes inside, where it was.
    const before = await page.getByRole("button", { name: "Select Orb" }).boundingBox();
    await row("Orb").dragTo(row("Group 1"));
    await expect(row("Group 1")).toContainText("3 inside");
    const after = await page.getByRole("button", { name: "Select Orb" }).boundingBox();
    expect(Math.abs(after!.x - before!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1);

    // The menu moves it back out, and in again.
    await row("Orb").click({ button: "right" });
    await menu(page).getByRole("menuitem", { name: "Move out of “Group 1”" }).click();
    await expect(row("Group 1")).toContainText("2 inside");
    await row("Orb").click({ button: "right" });
    await menu(page).getByRole("menuitem", { name: "Move into “Group 1”" }).click();
    await expect(row("Group 1")).toContainText("3 inside");
  });

  test("the right-click menu sends a layer to the back and brings it to the front", async ({
    page,
  }) => {
    await twoShapes(page);
    await page.getByRole("button", { name: "Select Ellipse 1" }).click({ button: "right" });
    await expect(menu(page).getByRole("menuitem").first()).toBeFocused();
    await menu(page)
      .getByRole("menuitem", { name: /Send to back/ })
      .click();
    await expect(menu(page)).toHaveCount(0);
    await expect(firstRow(page)).toContainText("Rectangle 1");

    // The layers panel has the same moves as buttons.
    await layers(page).getByRole("button", { name: "Bring to front" }).click();
    await expect(firstRow(page)).toContainText("Ellipse 1");
    await layers(page).getByRole("button", { name: "Send to back" }).click();
    await expect(firstRow(page)).toContainText("Rectangle 1");
  });

  test("the menu opens from the keyboard on a layer row, and Esc returns focus", async ({
    page,
  }) => {
    await twoShapes(page);
    const row = layers(page).getByRole("button", { name: /^Rectangle 1/ });
    await row.focus();
    await page.keyboard.press("Shift+F10");
    await expect(menu(page)).toHaveAccessibleName("Rectangle 1 layer");
    await expect(menu(page).getByRole("menuitem", { name: /Bring to front/ })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(menu(page).getByRole("menuitem", { name: /Delete/ })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu(page)).toHaveCount(0);
    await expect(row).toBeFocused();
  });

  test("a locked layer lets clicks through and stays put until it's unlocked", async ({ page }) => {
    await twoShapes(page);
    const rectangle = page.getByRole("button", { name: "Select Rectangle 1" });
    const lock = layers(page).getByRole("button", { name: "Lock Rectangle 1" });
    await lock.click();
    await expect(lock).toHaveAttribute("aria-pressed", "true");

    // A click where only the locked rectangle is selects nothing: it passes to the artboard.
    await page.getByRole("button", { name: "Select Ellipse 1" }).click();
    const box = (await rectangle.boundingBox())!;
    const ellipse = (await page.getByRole("button", { name: "Select Ellipse 1" }).boundingBox())!;
    const spot = [
      { x: box.x + 4, y: box.y + 4 },
      { x: box.x + box.width - 4, y: box.y + box.height - 4 },
    ].find(
      (point) =>
        point.x < ellipse.x ||
        point.x > ellipse.x + ellipse.width ||
        point.y < ellipse.y ||
        point.y > ellipse.y + ellipse.height,
    )!;
    await page.mouse.click(spot.x, spot.y);
    await expect(rectangle).toHaveAttribute("aria-pressed", "false");

    // Selected from the layers panel, it can be edited but not nudged.
    await layers(page)
      .getByRole("button", { name: /^Rectangle 1/ })
      .click();
    const x = await field(page, "X").inputValue();
    await page.keyboard.press("ArrowRight");
    await expect(field(page, "X")).toHaveValue(x);
    await expect(page.locator("[data-handle]")).toHaveCount(0);

    // ⇧⌘L unlocks it.
    await page.keyboard.press("ControlOrMeta+Shift+L");
    await expect(lock).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("ArrowRight");
    await expect(field(page, "X")).toHaveValue(String(Number(x) + 1));
  });

  test("a hidden layer isn't drawn, played in Try mode or exported", async ({ page }) => {
    await twoShapes(page);
    const ellipse = page.getByRole("button", { name: "Select Ellipse 1" });
    await ellipse.click({ button: "right" });
    await menu(page).getByRole("menuitem", { name: /^Hide/ }).click();
    await expect(ellipse).toBeHidden();
    await expect(layers(page).getByRole("button", { name: "Hide Ellipse 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel).toContainText("Hidden, so not exported: Ellipse 1.");
    await panel.getByRole("tab", { name: "index.html" }).click();
    await expect(panel.getByRole("tabpanel")).toContainText('data-ms-id="rect-1"');
    await expect(panel.getByRole("tabpanel")).not.toContainText("ellipse-1");
    await page.keyboard.press("Escape");

    // Try mode runs the page as it exports.
    await page.getByRole("radio", { name: "Try" }).check({ force: true });
    await expect(page.locator('[data-try-id="rect-1"]')).toHaveCount(1);
    await expect(page.locator('[data-try-id="ellipse-1"]')).toHaveCount(0);
    await page.keyboard.press("Escape");

    // ⇧⌘H shows it again.
    await layers(page)
      .getByRole("button", { name: /^Ellipse 1/ })
      .click();
    await page.keyboard.press("ControlOrMeta+Shift+H");
    await expect(ellipse).toBeVisible();
  });

  test("a layer centres on and aligns to the artboard", async ({ page }) => {
    await twoShapes(page);
    const caption = await page.getByText(/ · \d+ × \d+ · \d+%$/).textContent();
    const [, width = "0", height = "0"] = caption!.match(/(\d+) × (\d+)/)!;
    const size = async () => ({
      w: Number(await field(page, "W").inputValue()),
      h: Number(await field(page, "H").inputValue()),
    });

    await page.getByRole("button", { name: "Select Ellipse 1" }).click({ button: "right" });
    await menu(page).getByRole("menuitem", { name: "Centre on the artboard" }).click();
    const { w, h } = await size();
    await expect(field(page, "X")).toHaveValue(String(Math.round((Number(width) - w) / 2)));
    await expect(field(page, "Y")).toHaveValue(String(Math.round((Number(height) - h) / 2)));

    await inspector(page)
      .getByRole("button", { name: "Align to the right of the artboard" })
      .click();
    await expect(field(page, "X")).toHaveValue(String(Number(width) - w));
    await inspector(page).getByRole("button", { name: "Align to the top of the artboard" }).click();
    await expect(field(page, "Y")).toHaveValue("0");
  });
});

test.describe("Springs", () => {
  test("a spring preset bounces, and a feel sets the spring in one click", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "New" }).click();
    await page.getByRole("button", { name: "Add rectangle" }).click();
    await inspector(page).getByRole("button", { name: "Bounce in" }).click();
    const keys = page.getByRole("button", { name: /Scale keyframe at frame/ });
    await expect(keys).toHaveCount(2);

    await keys.first().click();
    await expect(field(page, "Ease")).toHaveValue("spring");
    const feels = inspector(page).getByRole("group", { name: "Spring feel" });
    await expect(feels.getByRole("button", { name: "Bouncy" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await feels.getByRole("button", { name: "Wobbly" }).click();
    await expect(field(page, "Stiffness")).toHaveValue("180");
    await expect(field(page, "Damping")).toHaveValue("6");
    await expect(feels.getByRole("button", { name: "Wobbly" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
