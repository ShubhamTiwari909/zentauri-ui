import { expect, test, type Page } from "@playwright/test";

/** Phase 7, second batch: SVG paths and drawing, scroll and in-view timelines, presets. */

const inspector = (page: Page) => page.getByRole("complementary", { name: "Inspector" });
const tabs = (page: Page) => page.getByRole("group", { name: "Timelines" });

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#2a52be" stroke-width="2">
  <circle cx="12" cy="12" r="10" />
  <polyline points="8 12 11 15 16 9" />
</svg>`;

test.describe("SVG paths", () => {
  test("an imported SVG becomes paths that draw on and export", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "New" }).click();
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Add SVG" }).click();
    await (
      await chooser
    ).setFiles({
      name: "check-circle.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(ICON),
    });
    // Two shapes: a group named after the file, holding two paths.
    await expect(inspector(page).getByRole("heading", { name: "check circle" })).toBeVisible();
    const layers = page.getByRole("navigation", { name: "Layers" });
    await expect(layers.getByRole("button", { name: /^Circle 1/ })).toBeVisible();

    await layers.getByRole("button", { name: /^Polyline 2/ }).click();
    await expect(inspector(page).getByRole("heading", { name: "Stroke" })).toBeVisible();
    await expect(inspector(page).getByLabel("Colour", { exact: true })).toHaveValue("#2A52BE");
    await inspector(page).getByRole("button", { name: "Draw on" }).click();
    await expect(page.getByRole("button", { name: /Draw keyframe at frame/ })).toHaveCount(2);

    // Halfway, the stroke is half drawn on the canvas.
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("End");
    const path = page.getByRole("button", { name: "Select Polyline 2" });
    await expect(path).toHaveCSS("--ms-draw", "1");

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel.getByRole("tabpanel")).toContainText('"--ms-draw"');
    await panel.getByRole("tab", { name: "index.html" }).click();
    await expect(panel.getByRole("tabpanel")).toContainText('pathLength="1"');
  });
});

test.describe("Scroll and in view", () => {
  test("adds a scroll timeline and moves its start and end lines", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Select Orb" }).click();
    await page.getByLabel("Add a timeline on the selected layer").selectOption("scroll");
    await expect(tabs(page).getByRole("button", { name: "Scroll · Orb" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const trigger = page.getByRole("group", { name: "Trigger" });
    await trigger.getByLabel("Start edge").selectOption("0.5");
    await trigger.getByLabel("Start", { exact: true }).fill("80");
    await trigger.getByLabel("Start", { exact: true }).blur();

    await inspector(page).getByLabel("Animate").selectOption("rotate");
    await page.getByRole("button", { name: "Export", exact: true }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel.getByRole("tabpanel")).toContainText('start: "50% 80%"');
    await expect(panel.getByRole("tabpanel")).toContainText("scrub: true");
  });

  test("warns when the scroll target moves in its own timeline", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Open a sample project").selectOption("scroll-story");
    await tabs(page).getByRole("button", { name: "Scroll · Chart line" }).click();
    const trigger = page.getByRole("group", { name: "Trigger" });
    await trigger.locator("select").first().selectOption({ label: "Chart panel" });
    await expect(page.getByRole("note")).toContainText("moves the line it's measured by");
  });

  test("an in-view timeline can play once", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Open a sample project").selectOption("scroll-story");
    await tabs(page).getByRole("button", { name: "In view · Badge label" }).click();
    const trigger = page.getByRole("group", { name: "Trigger" });
    await trigger.getByLabel("Only the first time").check();
    await expect(trigger).toContainText("Plays once it comes into view.");
  });
});

test.describe("Presets", () => {
  test("an entrance starts at the playhead, an interaction makes its timeline", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "New" }).click();
    await page.getByRole("button", { name: "Add rectangle" }).click();
    await inspector(page).getByRole("button", { name: "Fade in" }).click();
    await expect(page.getByRole("button", { name: /Opacity keyframe at frame/ })).toHaveCount(2);

    await inspector(page).getByRole("button", { name: "Lift on hover" }).click();
    await expect(tabs(page).getByRole("button", { name: "Hover · Rectangle 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("button", { name: /Y keyframe at frame/ })).toHaveCount(2);
  });

  test("a preset that would clash is refused with the reason", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Open a sample project").selectOption("pricing-card");
    await page
      .getByRole("navigation", { name: "Layers" })
      .getByRole("button", { name: /^Plan card/ })
      .click();
    await inspector(page).getByRole("button", { name: "Lift on hover" }).click();
    await expect(page.getByRole("alert")).toContainText("Lift on hover can't be applied here");
  });
});
