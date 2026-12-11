import { expect, test, type Page } from "@playwright/test";

/** Phase 7: springs, stagger, and hover and click timelines in the editor. */

const inspector = (page: Page) => page.getByRole("complementary", { name: "Inspector" });
const layers = (page: Page) => page.getByRole("navigation", { name: "Layers" });
const tabs = (page: Page) => page.getByRole("group", { name: "Timelines" });

async function openPricingCard(page: Page) {
  await page.goto("/");
  await page.getByLabel("Open a sample project").selectOption("pricing-card");
  await expect(tabs(page).getByRole("button", { name: "On load · Intro" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
}

/** The canvas node's scale, from its transform. */
const scaleOf = (page: Page, name: string) =>
  page.getByRole("button", { name: `Select ${name}` }).evaluate((node) => {
    const [a = 1, b = 0] = (getComputedStyle(node).transform.match(/[-\d.e]+/g) ?? []).map(Number);
    return Math.hypot(a, b);
  });

test.describe("Hover and click timelines", () => {
  test("switching to a hover timeline plays it with the page finished loading", async ({
    page,
  }) => {
    await openPricingCard(page);
    await tabs(page).getByRole("button", { name: "Hover · Plan card" }).click();
    await expect(page.getByLabel("Current time")).toHaveText("0.00 s · f0");
    await expect(page.getByRole("button", { name: /Scale keyframe at frame/ })).toHaveCount(2);
    // The load timeline's tracks aren't shown while editing the hover.
    await expect(page.getByRole("button", { name: /Y keyframe at frame/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Select Plan card" })).toHaveCSS("opacity", "1");

    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("End");
    await expect.poll(() => scaleOf(page, "Plan card")).toBeCloseTo(1.03, 3);

    // GSAP previews the same timeline.
    await page.getByLabel("GSAP").check({ force: true });
    await slider.focus();
    await page.keyboard.press("End");
    await expect.poll(() => scaleOf(page, "Plan card")).toBeCloseTo(1.03, 3);
  });

  test("adds a click timeline on the selected layer and exports its listener", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "New" }).click();
    await page.getByRole("button", { name: "Add rectangle" }).click();
    await page.getByLabel("Add a timeline on the selected layer").selectOption("click");
    const tab = tabs(page).getByRole("button", { name: "Click · Rectangle 1", exact: true });
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Nothing plays on click yet.")).toBeVisible();

    await inspector(page).getByLabel("Animate").selectOption("rotate");
    await expect(page.getByRole("button", { name: /Rotate keyframe at frame/ })).toHaveCount(2);
    await page.getByLabel("Each click").selectOption("restart");

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel.getByRole("tabpanel")).toContainText(
      'onPress("rect-1", () => replay(clickRectangle1));',
    );
    await page.keyboard.press("Escape");

    // Deleting the timeline takes its tracks and returns to the load timeline.
    await page.getByRole("button", { name: "Delete Click · Rectangle 1" }).click();
    await expect(tab).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Rotate keyframe/ })).toHaveCount(0);
  });

  test("a property can only play in one timeline", async ({ page }) => {
    await openPricingCard(page);
    await tabs(page).getByRole("button", { name: "Hover · Plan card" }).click();
    await layers(page)
      .getByRole("button", { name: /^Plan card/ })
      .click();
    const animate = inspector(page).getByLabel("Animate");
    // Y and opacity play on load; scale is already in this timeline.
    await expect(animate.locator("option", { hasText: /^Y$/ })).toHaveCount(0);
    await expect(animate.locator("option", { hasText: /^Opacity$/ })).toHaveCount(0);
    await expect(
      inspector(page).getByText("Y plays in On load · Intro", { exact: true }),
    ).toBeVisible();
    await inspector(page).getByRole("button", { name: "Show" }).first().click();
    await expect(tabs(page).getByRole("button", { name: "On load · Intro" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

test.describe("Springs", () => {
  test("a spring key shows its settle time and fits its segment to it", async ({ page }) => {
    await openPricingCard(page);
    await tabs(page).getByRole("button", { name: "Hover · Plan card" }).click();
    await page.getByRole("button", { name: "Scale keyframe at frame 0" }).click();
    await expect(inspector(page).getByLabel("Ease", { exact: true })).toHaveValue("spring");
    await expect(inspector(page).getByLabel("Stiffness")).toHaveValue("260");
    await expect(inspector(page).getByRole("img", { name: /settles in 0\.64 s/ })).toBeVisible();

    await inspector(page)
      .getByRole("button", { name: /Fit the segment/ })
      .click();
    await expect(page.getByRole("button", { name: "Scale keyframe at frame 15" })).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("button", { name: "Scale keyframe at frame 14" })).toBeVisible();
  });

  test("any segment can switch to a spring", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Opacity keyframe at frame 6" }).click();
    await inspector(page).getByLabel("Ease", { exact: true }).selectOption("spring");
    await expect(inspector(page).getByLabel("Damping")).toHaveValue("26");
    await expect(page.getByText(/spring 170\/26\/1/).first()).toBeVisible();
  });
});

test.describe("Stagger", () => {
  test("a group's track staggers its layers, and exports that way", async ({ page }) => {
    await openPricingCard(page);
    await layers(page)
      .getByRole("button", { name: /^Features/ })
      .click();
    const opacityStagger = inspector(page).getByLabel("Stagger").first();
    await expect(opacityStagger).toHaveValue("first");
    await opacityStagger.selectOption("center");
    await expect(page.getByText("Opacity ×3")).toBeVisible();

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel.getByRole("tabpanel")).toContainText(
      "stagger: (i) => 0.09 * Math.abs(i - 1)",
    );
  });
});
