import { expect, test } from "@playwright/test";

/**
 * MVP definition of done: no account, backend or network request is needed to create, preview,
 * save or export. Every request that leaves the dev server is blocked and recorded.
 */
test("creates, previews, saves and exports with every outside request blocked", async ({
  page,
}) => {
  const outside: string[] = [];
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "localhost" || url.protocol === "data:" || url.protocol === "blob:") {
      await route.continue();
    } else {
      outside.push(url.href);
      await route.abort();
    }
  });

  await page.goto("/");
  await page.getByRole("button", { name: "New" }).click();
  await page.getByRole("button", { name: "Add ellipse" }).click();
  await page
    .getByRole("complementary", { name: "Inspector" })
    .getByLabel("Animate")
    .selectOption("scale");

  for (const engine of ["GSAP", "Motion", "Web Animations", "Reference"]) {
    await page.getByLabel(engine, { exact: true }).check({ force: true });
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await page.waitForTimeout(300);
  }

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save" }).click();
  await download;

  await page.getByRole("button", { name: "Export" }).click();
  const panel = page.getByRole("complementary", { name: /Export/ });
  await panel.getByLabel("React").check({ force: true });
  await expect(panel.getByRole("tabpanel")).toContainText("export default function");

  expect(outside).toEqual([]);
});
