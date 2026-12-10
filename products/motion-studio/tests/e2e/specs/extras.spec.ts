import { expect, test, type Page } from "@playwright/test";

/** Phase 7 extras: Try mode, pinned scroll, and morphing between shapes. */

const inspector = (page: Page) => page.getByRole("complementary", { name: "Inspector" });
const tabs = (page: Page) => page.getByRole("group", { name: "Timelines" });
const live = (page: Page, id: string) => page.locator(`[data-try-id="${id}"]`);

async function open(page: Page, sample: string) {
  await page.goto("/");
  await page.getByLabel("Open a sample project").selectOption(sample);
}

const scaleOf = (page: Page, id: string) =>
  live(page, id).evaluate((node) => {
    const [a = 1, b = 0] = (getComputedStyle(node).transform.match(/[-\d.e]+/g) ?? []).map(Number);
    return Math.hypot(a, b);
  });

/** Scroll Try mode's well to a fraction of its scroll range. */
const scrollWell = (page: Page, fraction: number) =>
  page.locator("[data-try-well]").evaluate((well, fraction) => {
    well.scrollTop = (well.scrollHeight - well.clientHeight) * fraction;
    well.dispatchEvent(new Event("scroll"));
  }, fraction);

test.describe("Try mode", () => {
  test("a scrolling page says where the animation is, and scrolls to it", async ({ page }) => {
    await open(page, "tour-triggers");
    await page.getByRole("radio", { name: "Try" }).check({ force: true });
    await expect(page.getByText("The animation is further down the page")).toBeVisible();
    await page.getByRole("button", { name: "Scroll to the animation" }).click();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const well = document.querySelector("[data-try-well]")!.getBoundingClientRect();
          const board = document
            .querySelector('[aria-label="Artboard, live"]')!
            .getBoundingClientRect();
          return board.top >= well.top && board.bottom <= well.bottom;
        }),
      )
      .toBe(true);
  });

  test("the artboard runs as a page: load plays, hover and click play their timelines", async ({
    page,
  }) => {
    await open(page, "pricing-card");
    await page.getByRole("radio", { name: "Try" }).check({ force: true });
    // The load animation plays from the start.
    await expect
      .poll(() => live(page, "plan").evaluate((n) => getComputedStyle(n).opacity))
      .toBe("1");

    await live(page, "plan").hover();
    await expect.poll(() => scaleOf(page, "plan")).toBeCloseTo(1.03, 2);
    await page.mouse.move(5, 5);
    await expect.poll(() => scaleOf(page, "plan")).toBeCloseTo(1, 2);

    await live(page, "button").click();
    await expect(live(page, "button-surface")).toHaveCSS("background-color", "rgb(47, 158, 107)");
    await live(page, "button").click();
    await expect(live(page, "button-surface")).toHaveCSS("background-color", "rgb(31, 26, 20)");

    // Nothing here edits; Esc goes back to editing.
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Select Plan card" })).toBeVisible();
  });

  test("scrolling the well plays scroll and in-view timelines", async ({ page }) => {
    await open(page, "scroll-story");
    await page.getByRole("radio", { name: "Try" }).check({ force: true });
    const draw = () =>
      live(page, "chart").evaluate((n) => getComputedStyle(n).getPropertyValue("--ms-draw").trim());
    await expect.poll(draw).toBe("0");
    await scrollWell(page, 0.5);
    await expect.poll(async () => Number(await draw())).toBeGreaterThan(0);
    await expect
      .poll(() => live(page, "badge-label").evaluate((n) => getComputedStyle(n).opacity))
      .toBe("1");
  });

  test("a pinned stage stays at the top of the well while its timeline plays", async ({ page }) => {
    await open(page, "shape-shift");
    await page.getByRole("radio", { name: "Try" }).check({ force: true });
    await scrollWell(page, 0.4);
    const offset = await page.evaluate(() => {
      const well = document.querySelector("[data-try-well]")!.getBoundingClientRect();
      const board = document
        .querySelector('[aria-label="Artboard, live"]')!
        .getBoundingClientRect();
      return board.top - well.top;
    });
    expect(Math.abs(offset)).toBeLessThanOrEqual(1);
    await expect
      .poll(() => live(page, "progress").evaluate((n) => getComputedStyle(n).transform))
      .not.toBe("matrix(1, 0, 0, 1, -1440, 0)");
  });
});

test.describe("Pinned scroll", () => {
  test("pins the whole animation, and not beside scroll timelines", async ({ page }) => {
    await open(page, "scroll-story");
    const add = page.getByLabel("Add a timeline on the selected layer");
    await expect(add.locator('option[value="pin"]')).toBeDisabled();

    await open(page, "hero-entrance");
    await add.selectOption("pin");
    await expect(tabs(page).getByRole("button", { name: "Pinned scroll · 2×" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("group", { name: "Trigger" }).getByLabel("Windows").fill("3");
    await page.getByRole("group", { name: "Trigger" }).getByLabel("Windows").blur();
    await page.getByRole("button", { name: "Select Orb" }).click();
    await inspector(page).getByLabel("Animate").selectOption("rotate");

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel.getByRole("tabpanel")).toContainText('start: "top top"');
    await panel.getByRole("tab", { name: "styles.css" }).click();
    await expect(panel.getByRole("tabpanel")).toContainText("height: calc(100vh * 4);");
  });
});

test.describe("Morphing", () => {
  const svg = (shape: string) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#2a52be">${shape}</svg>`,
    );

  test("a path morphs to a shape from an SVG, and exports the morph", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "New" }).click();
    const add = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Add SVG" }).click();
    await (
      await add
    ).setFiles({
      name: "ring.svg",
      mimeType: "image/svg+xml",
      buffer: svg('<circle cx="50" cy="50" r="40" />'),
    });

    const pick = page.waitForEvent("filechooser");
    await inspector(page).getByRole("button", { name: "Morph to an SVG shape…" }).click();
    await (
      await pick
    ).setFiles({
      name: "diamond.svg",
      mimeType: "image/svg+xml",
      buffer: svg('<polygon points="50 5 95 50 50 95 5 50" />'),
    });
    await expect(page.getByRole("button", { name: /Shape keyframe at frame/ })).toHaveCount(2);
    await expect(inspector(page)).toContainText("Shape · 48 pts");

    // At the end, the canvas draws the diamond, resampled to the ring's 48 points.
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("End");
    const end = (await page.locator("[data-canvas-id] path").getAttribute("d")) ?? "";
    expect(end.match(/[ML] /g)).toHaveLength(48);
    for (const corner of ["50 5", "95 50", "50 95", "5 50"]) expect(end).toContain(` ${corner} `);

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const panel = page.getByRole("complementary", { name: /Export/ });
    await expect(panel.getByRole("tabpanel")).toContainText("attr: { d:");
  });
});
