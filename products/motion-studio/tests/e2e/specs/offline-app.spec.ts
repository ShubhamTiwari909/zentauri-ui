import { BRAND } from "@motion-studio/core";
import { expect, test, type Page } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

/**
 * The offline app (ADR 0011). The service worker only runs in production builds, so these tests
 * use the built editor on the preview server. The update test rewrites the built worker, so the
 * tests in this file run one at a time.
 */
const APP = "http://localhost:4173/";
const BUILT_WORKER = fileURLToPath(new URL("../../../apps/editor/dist/sw.js", import.meta.url));

test.describe.configure({ mode: "serial" });

type Manifest = {
  name: string;
  display: string;
  start_url: string;
  icons: { src: string; type: string; purpose?: string }[];
};

/** Load the editor and wait until its service worker controls the page. */
async function install(page: Page) {
  await page.goto(APP);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

test("installs as an app, with a manifest and icons", async ({ page, request }) => {
  await page.goto(APP);
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = (await (await request.get(new URL(href!, APP).href)).json()) as Manifest;
  expect(manifest).toMatchObject({ name: BRAND.name, display: "standalone", start_url: "./" });
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, APP).href);
    expect(response.ok(), icon.src).toBe(true);
    expect(response.headers()["content-type"]).toContain(icon.type);
  }
  expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);
});

test("blocks external image requests in the production editor", async ({ page }) => {
  const response = await page.goto(APP);
  expect(response?.headers()["content-security-policy"]).toContain("img-src 'self' data: blob:");
  let networkRequested = false;
  await page.route("https://example.invalid/studio-test-image.png", async (route) => {
    networkRequested = true;
    await route.abort();
  });
  const blocked = await page.evaluate(async () => {
    const violation = new Promise<string>((resolve) => {
      window.addEventListener(
        "securitypolicyviolation",
        (event) => resolve(event.effectiveDirective),
        {
          once: true,
        },
      );
    });
    const image = new Image();
    image.src = "https://example.invalid/studio-test-image.png";
    return violation;
  });
  expect(blocked).toBe("img-src");
  expect(networkRequested).toBe(false);
});

test("opens and works with no network once it has loaded", async ({ page, context }) => {
  await install(page);
  await context.setOffline(true);
  await page.reload();

  await page.getByLabel("Open a sample project").selectOption("shape-shift");
  for (const engine of ["GSAP", "Motion", "Web Animations"]) {
    await page.getByLabel(engine, { exact: true }).check({ force: true });
    await page.getByRole("button", { name: "Play", exact: true }).click();
  }
  // Exporting loads the formatter on demand, TypeScript's included.
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const panel = page.getByRole("complementary", { name: /Export/ });
  await panel.getByLabel("React").check({ force: true });
  await panel.getByLabel("TypeScript").check({ force: true });
  await expect(panel.getByRole("tabpanel")).toContainText("export default function ShapeShift");

  const fonts = await page.evaluate(() => [...document.fonts].map((font) => font.status));
  expect(fonts).not.toContain("error");
});

test("offers a new version, then saves and reloads into it", async ({ page }) => {
  await install(page);
  await page.getByRole("button", { name: "New" }).click();
  await page.getByRole("button", { name: "Add ellipse" }).click();

  const current = await readFile(BUILT_WORKER, "utf8");
  try {
    // Stand in for the next deploy: the same files under a new version.
    await writeFile(
      BUILT_WORKER,
      current.replace(/const VERSION = "(\w+)"/, 'const VERSION = "$1next"'),
    );
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())!.update();
    });
    const notice = page.getByRole("status").filter({ hasText: "A new version is ready" });
    await expect(notice).toBeVisible();

    await Promise.all([
      page.waitForEvent("load"),
      notice.getByRole("button", { name: "Reload" }).click(),
    ]);
    await expect(notice).toHaveCount(0);
    // The edit was saved before the reload, and the old version's cache is gone.
    await expect(
      page.getByRole("navigation", { name: "Layers" }).getByRole("button", { name: /^Ellipse 1/ }),
    ).toBeVisible();
    expect(await page.evaluate(() => caches.keys())).toEqual([
      expect.stringMatching(/^motion-studio-\w+next$/),
    ]);
  } finally {
    await writeFile(BUILT_WORKER, current);
  }
});
