import { expect, test } from "@playwright/test";

test.describe("Editor shell", () => {
  test("opens the sample project", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Motion Studio");
    await expect(page.getByRole("status", { name: "Save status" })).toHaveText("Not edited yet");
    await expect(
      page.getByRole("navigation", { name: "Layers" }).getByRole("listitem"),
    ).toHaveCount(5);
    await expect(page.getByRole("button", { name: "Export" })).toBeEnabled();
  });

  test("the Samples menu has a feature tour, and each tour sample opens", async ({ page }) => {
    await page.goto("/");
    const menu = page.getByLabel("Open a sample project");
    const tour = menu.locator('optgroup[label="Feature tour"] option');
    await expect(tour).toHaveText([
      "Properties",
      "Easing",
      "Stagger",
      "Triggers",
      "Paths and shapes",
      "Styles",
    ]);
    const inspector = page.getByRole("complementary", { name: "Inspector" });
    for (const [id, name] of [
      ["tour-properties", "Tour: Properties"],
      ["tour-easing", "Tour: Easing"],
      ["tour-stagger", "Tour: Stagger"],
      ["tour-triggers", "Tour: Triggers"],
      ["tour-paths", "Tour: Paths and shapes"],
      ["tour-styles", "Tour: Styles"],
    ] as const) {
      await menu.selectOption(id);
      await expect(inspector.getByRole("heading", { name })).toBeVisible();
    }
    // Styles: the backdrop is locked and one layer is hidden, both marked in the Layers panel.
    const layers = page.getByRole("navigation", { name: "Layers" });
    await expect(layers.getByText("Hidden layer")).toBeVisible();
  });

  test("selecting a layer updates the inspector", async ({ page }) => {
    await page.goto("/");
    const inspector = page.getByRole("complementary", { name: "Inspector" });
    await expect(inspector.getByRole("heading", { name: "Hero entrance" })).toBeVisible();

    await page
      .getByRole("navigation", { name: "Layers" })
      .getByRole("button", { name: /^Orb/ })
      .click();
    await expect(inspector.getByRole("heading", { name: "Orb" })).toBeVisible();
    await expect(inspector.getByRole("heading", { name: "Animation · 2 tracks" })).toBeVisible();
  });

  test("the page never scrolls, whatever is selected: panels scroll inside themselves", async ({
    page,
  }) => {
    await page.goto("/");
    const layers = page.getByRole("navigation", { name: "Layers" });
    const fits = () =>
      page.evaluate(() => {
        const root = document.scrollingElement!;
        return root.scrollHeight <= innerHeight && root.scrollWidth <= innerWidth;
      });
    // Anything positioned in the Inspector (screen-reader labels, file inputs) is placed against
    // it; placed against the page instead, a long Inspector made the whole page scroll.
    const strays = () =>
      page.evaluate(() => {
        const inspector = document.querySelector('aside[aria-label="Inspector"]')!;
        return [...inspector.querySelectorAll<HTMLElement>("*")].filter(
          (el) =>
            getComputedStyle(el).position === "absolute" && !inspector.contains(el.offsetParent),
        ).length;
      });
    for (const sample of ["hero-entrance", "product-card", "event-ticket", "scroll-story"]) {
      await page.getByLabel("Open a sample project").selectOption(sample);
      const rows = layers.getByRole("listitem");
      for (let i = 0; i < (await rows.count()); i++) {
        await rows.nth(i).getByRole("button").first().click();
        expect(await strays(), `${sample}, layer ${i + 1}`).toBe(0);
        expect(await fits(), `${sample}, layer ${i + 1}`).toBe(true);
      }
    }
  });

  test("the top bar fits the narrowest supported window, 1024 px", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/");
    const bar = page.getByRole("banner");
    const { scroll, client } = await bar.evaluate((node) => ({
      scroll: node.scrollWidth,
      client: node.clientWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(client);
    const exportButton = page.getByRole("button", { name: "Export", exact: true });
    expect(
      (await exportButton.boundingBox())!.x + (await exportButton.boundingBox())!.width,
    ).toBeLessThanOrEqual(1024);
    // Short names show, the full ones stay for screen readers and in tooltips.
    await expect(page.getByLabel("Web Animations", { exact: true })).toBeAttached();
    await expect(bar.getByText("WAAPI")).toBeVisible();
  });

  test("clearing the selection shows the project summary", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("region", { name: "Canvas" }).click({ position: { x: 12, y: 12 } });
    const inspector = page.getByRole("complementary", { name: "Inspector" });
    await expect(inspector.getByRole("heading", { name: "Hero entrance" })).toBeVisible();
  });

  test("narrow windows get an explanation instead of a broken layout", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Motion Studio needs a wider window" }),
    ).toBeVisible();
  });
});
