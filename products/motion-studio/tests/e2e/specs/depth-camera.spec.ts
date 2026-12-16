import { test, expect } from "@playwright/test";
import { chain, perspective, move, corners } from "../../../packages/core/src/depth/matrix";
test("800 px perspective agrees with four unrounded card corners", async ({ page }) => {
  for (const z of [0, 200]) {
    await page.setContent(
      '<style>body{margin:0}</style><main style="width:200px;height:100px;perspective:800px"><div id="card" style="width:100%;height:100%;transform:translateZ(' +
        z +
        'px)"></div></main>',
    );
    const expected = corners(chain(move(100, 50), perspective(800), move(-100, -50, z)), 200, 100);
    const actual = await page.locator("#card").evaluate((node) =>
      [
        [0, 0],
        [200, 0],
        [200, 100],
        [0, 100],
      ].map(([x, y]) => {
        const marker = document.createElement("i");
        marker.style.cssText = "position:absolute;left:" + x + "px;top:" + y + "px";
        node.append(marker);
        const r = marker.getBoundingClientRect();
        return { x: r.x, y: r.y };
      }),
    );
    expected.forEach((p, i) =>
      expect(Math.hypot(p.x - actual[i]!.x, p.y - actual[i]!.y)).toBeLessThan(0.5),
    );
  }
});
import { ProjectSchema, projectDepth, type Project } from "@motion-studio/core";
import { exportProject } from "@motion-studio/exporters";
import { vanilla } from "../support/inspection";
import { type Page } from "@playwright/test";
import flip from "../../../examples/depth/card-flip.motionstudio.json" with { type: "json" };
import stack from "../../../examples/depth/depth-stack.motionstudio.json" with { type: "json" };
import iso from "../../../examples/depth/isometric.motionstudio.json" with { type: "json" };
import parallax from "../../../examples/depth/parallax.motionstudio.json" with { type: "json" };

async function serve(page: Page, project: Project) {
  const files = exportProject(project, vanilla).files;
  await page.route("https://depth.test/**", (route) => {
    const f = files.find((f) => f.path === new URL(route.request().url()).pathname.slice(1));
    return f
      ? route.fulfill({
          body: f.contents,
          contentType: f.path.endsWith(".js")
            ? "text/javascript"
            : f.path.endsWith(".css")
              ? "text/css"
              : "text/html",
        })
      : route.abort();
  });
  await page.goto("https://depth.test/index.html");
}
async function seek(page: Page, time: number) {
  await page.evaluate(async (ms) => {
    const path = "./animation.js";
    const { timeline } = await import(path);
    timeline.pause();
    timeline.seek(ms);
    await new Promise(requestAnimationFrame);
  }, time);
}
async function compare(
  page: Page,
  project: Project,
  id: string,
  time: number,
  attribute = "data-ms-id",
) {
  const expected = projectDepth(project, time).find((el) => el.id === id)!;
  const observed = await page.locator("[" + attribute + '="' + id + '"]').evaluate((el) => {
    const stage = el.closest("[data-ms-world]")!.parentElement!;
    const rect = stage.getBoundingClientRect(),
      zoom = rect.width / stage.clientWidth;
    return [
      [0, 0],
      [100, 0],
      [100, 100],
      [0, 100],
    ].map(([x, y]) => {
      const marker = document.createElement("i");
      marker.style.cssText = "position:absolute;width:0;height:0;left:" + x + "%;top:" + y + "%";
      el.append(marker);
      const r = marker.getBoundingClientRect();
      marker.remove();
      return { x: (r.x - rect.left) / zoom, y: (r.y - rect.top) / zoom };
    });
  });
  expected.points.forEach((p, i) =>
    expect(
      Math.hypot(p.x - observed[i]!.x, p.y - observed[i]!.y),
      id + " at " + time + " corner " + i,
    ).toBeLessThan(0.5),
  );
}
for (const source of [flip, stack, iso, parallax]) {
  test("projected corners · " + source.project.name, async ({ page }, info) => {
    const project = ProjectSchema.parse(source);
    await serve(page, project);
    for (const t of [0, 350, 700, 1050, 1400]) {
      await seek(page, t);
      for (const layer of project.depth!.layers) await compare(page, project, layer.id, t);
      if (t === 350)
        await info.attach("projection", {
          body: await page.locator("[data-ms-stage]").screenshot(),
          contentType: "image/png",
        });
    }
  });
}
test("only the facing action is tabbable and live reduction finishes the camera", async ({
  page,
  browserName,
}) => {
  // WebKit on macOS uses Option-Tab to include buttons in keyboard navigation.
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await serve(page, ProjectSchema.parse(flip));
  await seek(page, 0);
  await page.keyboard.press(tab);
  await expect(page.getByRole("button", { name: "Explore" })).toBeFocused();
  await seek(page, 700);
  await expect(page.getByRole("button")).toHaveCount(0);
  await seek(page, 1400);
  await expect(page.getByRole("button")).toHaveCount(1);
  await page.keyboard.press(tab);
  await expect(page.getByRole("button", { name: "Details" })).toBeFocused();
  await seek(page, 100);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "Details" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Details" })).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(1);
  expect(
    await page.evaluate(() => document.getAnimations().some((a) => a.playState === "running")),
  ).toBe(false);
});
for (const colorScheme of ["light", "dark"] as const)
  test("author depth at 1024 · " + colorScheme, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Depth & camera" });
    await trigger.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Depth & camera" });
    await dialog.getByLabel("Scene", { exact: true }).selectOption("Card flip");
    await expect(dialog.getByText(/Projected 200.00 × 100.00/)).toBeVisible();
    const z = dialog.getByLabel("Depth Z");
    await z.fill("199");
    await z.press("ArrowUp");
    await expect(dialog.getByText(/Projected 266.67 × 133.33/)).toBeVisible();
    await z.fill("780");
    await expect(dialog.getByRole("alert")).toContainText("camera plane");
    await dialog.getByText("Revert preview").click();
    await dialog.getByLabel("Scene", { exact: true }).selectOption("Isometric");
    await dialog.getByLabel("Replace current layers and timelines").check();
    await dialog.getByRole("button", { name: "Apply depth" }).click();
    await expect(trigger).toBeFocused();
    await compare(page, ProjectSchema.parse(iso), "title", 0, "data-canvas-id");
    await page.getByRole("radio", { name: "Try" }).check({ force: true });
    await compare(page, ProjectSchema.parse(iso), "title", 1400, "data-try-id");
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.locator("[data-ms-world]")).toHaveCount(0);
  });

const tiltProject = () =>
  ProjectSchema.parse({
    ...flip,
    elements: [{ ...flip.elements[0], behavior: { version: 1, preset: "magnetic" } }],
    depth: { version: 1, layers: [{ id: "front", tiltDeg: 10 }] },
  });
async function tilt(page: Page) {
  const button = page.getByRole("button", { name: "Explore", exact: true });
  const visual = button.locator("[data-ms-visual]");
  const box = await button.boundingBox();
  await button.hover({ position: { x: 10, y: 10 } });
  await expect(visual).not.toHaveCSS("rotate", "none");
  expect(await button.boundingBox()).toEqual(box);
  await page.keyboard.press("Escape");
  await expect(visual).toHaveCSS("rotate", "none");
  await button.hover({ position: { x: 20, y: 20 } });
  await expect(visual).not.toHaveCSS("rotate", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(visual).toHaveCSS("rotate", "none");
  await button.hover({ position: { x: 25, y: 15 } });
  await expect(visual).toHaveCSS("rotate", "none");
}
test("stationary magnetic hit box, tilt cancellation and reduction", async ({ page }) => {
  await serve(page, tiltProject());
  await tilt(page);
});
test("Try tilt uses the same stationary control", async ({ page }) => {
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await (
    await chooser
  ).setFiles({
    name: "tilt.motionstudio.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(tiltProject())),
  });
  await expect(page.getByText("tilt.motionstudio.json")).toBeVisible();
  await page.getByRole("radio", { name: "Try" }).check({ force: true });
  await tilt(page);
});

test("depth ancestors stay unflattened while a leaf paints filters and clips", async ({ page }) => {
  const project = ProjectSchema.parse(iso);
  const screen = project.elements.find((e) => e.id === "screen")!;
  screen.style.filter = { blur: 1 };
  await serve(page, project);
  await seek(page, 350);
  await compare(page, project, "title", 350);
  const deck = page.locator('[data-ms-id="deck"]');
  await expect(deck).toHaveCSS("transform-style", "preserve-3d");
  await expect(page.locator("[data-ms-world]")).toHaveCSS("transform-style", "preserve-3d");
  await expect(page.locator('[data-ms-id="screen"]')).toHaveCSS("filter", "blur(1px)");
  const anchor = page.locator('[data-ms-id="title"]');
  const original = await anchor.boundingBox();
  for (const property of [
    "overflow:hidden",
    "opacity:0.8",
    "filter:blur(1px)",
    "clip-path:inset(0px)",
    "mask-image:linear-gradient(black,black)",
  ]) {
    const before = await deck.getAttribute("style");
    await deck.evaluate((node, css) => {
      (node as HTMLElement).style.cssText += ";" + css;
    }, property);
    const flattened = await anchor.boundingBox();
    expect(Math.abs(flattened!.y - original!.y), property).toBeGreaterThan(0.5);
    await deck.evaluate((node, css) => node.setAttribute("style", css ?? ""), before);
  }
  await compare(page, project, "title", 350);
});
