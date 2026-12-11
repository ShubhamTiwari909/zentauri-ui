import { expect, test } from "@playwright/test";

test("enforces the production docs policy and keeps theme switching and search working", async ({
  page,
}) => {
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      document.documentElement.setAttribute("data-csp-violation", event.effectiveDirective);
    });
  });
  const response = await page.goto("/getting-started/");
  const policy = response?.headers()["content-security-policy"];
  expect(policy).toContain("frame-ancestors 'none'");
  expect(policy).toMatch(/script-src 'self' 'wasm-unsafe-eval' 'sha256-/);
  const root = page.locator("html");

  await page.locator("starlight-theme-select select").first().selectOption("dark");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "dark");

  await page.getByRole("button", { name: "Search", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Search" });
  await dialog.locator("input").fill("MCP");
  await expect(dialog.getByRole("link", { name: /AI assistants/ }).first()).toBeVisible();
  await expect(root).not.toHaveAttribute("data-csp-violation", /.+/);

  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "document.documentElement.setAttribute('data-csp-probe', 'ran')";
    document.head.append(script);
  });
  await expect(root).toHaveAttribute("data-csp-violation", "script-src-elem");
  await expect(root).not.toHaveAttribute("data-csp-probe", "ran");
});
