import { test, expect } from "@playwright/test";
import { cases } from "../../../packages/fixtures/src/direction/cases";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { launch } from "@motion-studio/core/direction";
import { newDraft, Workspace } from "../../../packages/mcp/src/workspace";
import { planBrief } from "../../../packages/mcp/src/direction";

for (const colorScheme of ["light", "dark"] as const)
  test("compare launch, fit, cancel and undo · " + colorScheme, async ({ page }, info) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const dialog = page.getByRole("dialog", { name: "Creative direction" });
    await button("New").click();
    const open = button("Creative direction");
    await open.focus();
    await open.press("Enter");
    await expect(dialog).toContainText("mp4 unavailable");
    await expect(dialog).toContainText("react-css-waapi-ts generated");
    const phone = dialog.getByLabel("Also fit 375 × 812");
    await phone.check();
    await expect(dialog).toContainText("One shared layout");
    await phone.uncheck();
    const style = dialog.getByLabel("Style", { exact: true });
    await style.focus();
    await style.press("e");
    await expect(style).toHaveValue("editorial");
    await expect(button("Apply rise")).toBeVisible();
    await info.attach("comparison", { body: await page.screenshot(), contentType: "image/png" });
    if (process.env.DIRECTION_SCREENSHOTS)
      await page.screenshot({
        path: process.env.DIRECTION_SCREENSHOTS + "/" + colorScheme + ".png",
      });
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
    const chooser = page.waitForEvent("filechooser");
    await button("Open").click();
    await (
      await chooser
    ).setFiles({
      name: "mobile.motionstudio.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(cases.find((c) => c.kind === "mobile")!.source)),
    });
    await open.click();
    await expect(dialog).toContainText("Adjusted cta");
    await dialog.getByLabel("Fit clipping").uncheck();
    await expect(dialog).toContainText("Fit the entrance");
    await dialog.getByLabel("Fit clipping").check();
    await button("Apply slide").click();
    await expect(dialog).toBeHidden();
    await expect(button("On load · Launch · slide").first()).toBeVisible();
    await page.keyboard.press((process.platform === "darwin" ? "Meta" : "Control") + "+z");
    await expect(button("On load · Launch · slide")).toHaveCount(0);
  });

test("captures a launch contact sheet and checks delivered motion without saving", async () => {
  test.skip(process.env.MOTION_STUDIO_INSPECT !== "1", "Optional local evidence capture");
  test.setTimeout(120000);
  const root = await mkdtemp(join(process.env.DIRECTION_EVIDENCE ?? tmpdir(), "launch-"));
  const workspace = new Workspace();
  const projectId = workspace.open(newDraft("Launch", 1440, 900), "Launch");
  try {
    const result = await planBrief(
      workspace,
      { projectId, baseRevision: 0, brief: { ...launch, maxVariants: 1 }, capture: true },
      root,
      new AbortController().signal,
    );
    if (process.env.DIRECTION_EVIDENCE)
      await writeFile(join(root, "result.json"), JSON.stringify(result, null, 2));
    if (!result.ok) throw Error("No plan");
    const evidence = result.candidates[0]!.evidence;
    expect(evidence.reference, JSON.stringify(evidence).slice(0, 300)).toBeTruthy();
    expect(evidence.status).toBe("passed");
    expect(evidence.binding).toHaveProperty("status", "passed");
    expect(evidence.reduced).toHaveProperty("status", "passed");
    expect(workspace.get(projectId).revision).toBe(0);
  } finally {
    if (!process.env.DIRECTION_EVIDENCE) await rm(root, { recursive: true, force: true });
  }
});
