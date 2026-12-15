import { expect, test, type Page } from "@playwright/test";
import { canonicalJson, loadProject, planOperations } from "@motion-studio/core";
import { heroEntrance } from "@motion-studio/fixtures";
import { createHash } from "node:crypto";
const mod = process.platform === "darwin" ? "Meta" : "Control";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
test("compare, cancel and undo one complete retime", async ({ page }) => {
  await page.goto("/");
  const open = button(page, "Retime");
  const dialog = page.getByRole("dialog");
  const end = page.locator('[data-track="cta-bg"][data-t="1600"]');
  await open.click();
  await button(page, "1.5×").click();
  await expect(dialog).toContainText("1600 ms → 2400 ms");
  await expect(dialog.getByRole("slider", { name: "Comparison playhead" })).toHaveAttribute(
    "aria-valuetext",
    "1200 ms",
  );
  await button(page, "Original").click();
  await page.getByLabel("Match progress").check();
  await expect(dialog).toContainText("800 ms / 1600 ms");
  await button(page, "Preview").click();
  await expect(dialog).toContainText("1200 ms / 2400 ms");
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await expect(end).toHaveCount(1);
  await open.click();
  await page.getByLabel("Duration (ms)").fill("2400");
  await button(page, "Apply timing").click();
  await expect(page.locator('[data-track="cta-bg"][data-t="2400"]')).toHaveCount(1);
  await page.keyboard.press(mod + "+z");
  await expect(end).toHaveCount(1);
});
test("remaps selected keys and keeps other tracks unchanged", async ({ page }) => {
  await page.goto("/");
  await button(page, "Opacity keyframe at frame 6").click();
  await button(page, "Opacity keyframe at frame 23").click({ modifiers: ["Shift"] });
  await button(page, "Retime").click();
  await expect(page.getByLabel("Duration (ms)")).toHaveValue("700");
  await button(page, "2×").click();
  await button(page, "Apply timing").click();
  await expect(page.locator('[data-track="headline-opacity"][data-t="1650"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator('[data-track="headline-y"][data-t="1050"]')).toHaveCount(1);
});
test("restores a named checkpoint into a fresh document", async ({ page }) => {
  await page.goto("/");
  await button(page, "Retime").click();
  await page.getByText(/Checkpoints ·/).click();
  await page.getByLabel("Checkpoint name").fill("Before");
  await button(page, "Save checkpoint").click();
  await expect(page.getByText("Saved on this device.", { exact: true })).toBeVisible();
  await button(page, "2×").click();
  await button(page, "Apply timing").click();
  await button(page, "Retime").click();
  await page.getByText(/Checkpoints ·/).click();
  await button(page, "Open copy").click();
  await expect(page.getByText("Before-copy.motionstudio.json")).toBeVisible();
  await expect(page.locator('[data-track="cta-bg"][data-t="1600"]')).toHaveCount(1);
});
test("a failed checkpoint offers a download without applying the edit", async ({ page }) => {
  await page.goto("/");
  await button(page, "Retime").click();
  await page.getByText(/Checkpoints ·/).click();
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("Full", "QuotaExceededError");
    };
  });
  await button(page, "Save checkpoint").click();
  await expect(button(page, "Download current project")).toBeVisible();
  await button(page, "Cancel").click();
  await expect(page.locator('[data-track="cta-bg"][data-t="1600"]')).toHaveCount(1);
});
test("browser and Node agree on candidate bytes", async ({ page }) => {
  await page.goto("/");
  const loaded = loadProject(heroEntrance);
  if (!loaded.ok) throw loaded.error;
  const result = planOperations(loaded.project, [
    { op: "scaleTime", timelineId: "intro", factor: 1.5 },
  ]);
  if (!result.ok) throw Error("invalid candidate");
  const node = createHash("sha256").update(canonicalJson(result.project)).digest("hex");
  const browser = await page.evaluate(async (project) => {
    const canonical = (value: unknown) =>
      JSON.stringify(value, (_, v) =>
        v && typeof v === "object" && !Array.isArray(v)
          ? Object.fromEntries(
              Object.keys(v)
                .sort()
                .map((k) => [k, v[k]]),
            )
          : v,
      );
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(canonical(project)),
    );
    return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
  }, result.project);
  expect(browser).toBe(node);
});
