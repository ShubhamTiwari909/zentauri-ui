import { expect, test, type Page } from "@playwright/test";
import { ProjectSchema } from "@motion-studio/core";
import { createDelivery, exportProject } from "@motion-studio/exporters";
import source from "../../../examples/controls.motionstudio.json" with { type: "json" };
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
import { createServer } from "vite";
import { react, vanilla } from "../support/inspection";
async function open(page: Page) {
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await (
    await chooser
  ).setFiles({
    name: "controls.motionstudio.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(source)),
  });
  await expect(
    page.getByRole("button", { name: "Select Magnetic", exact: true }).first(),
  ).toBeVisible();
}
for (const target of ["Try", "Vanilla"]) {
  test(
    target + " preserves native activation, travel, cancellation and keyboard parity",
    async ({ page }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const project = ProjectSchema.parse(source);
      if (target === "Try") {
        await open(page);
        await page.getByRole("radio", { name: "Try" }).check({ force: true });
      } else {
        const files = exportProject(project, vanilla).files;
        await page.route("https://control.test/**", (route) => {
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
        await page.goto("https://control.test/index.html");
      }
      const button = page.getByRole("button", { name: "Reserve a seat", exact: true });
      expect(errors).toEqual([]);
      await expect(button.locator("[data-ms-owned]")).toHaveCount(1);
      await button.evaluate((el) => {
        el.addEventListener("ms-state", (e) => (el.dataset.pose = (e as CustomEvent).detail.state));
        el.addEventListener(
          "click",
          () => (el.dataset.count = String(Number(el.dataset.count ?? 0) + 1)),
        );
      });
      const trace = [];
      for (const step of [
        () => button.hover(),
        () => button.focus(),
        () => page.mouse.move(1, 1),
        () => page.keyboard.down("Space"),
        () => page.keyboard.up("Space"),
        () => button.blur(),
      ]) {
        await step();
        trace.push(
          await button.evaluate((el) => ({
            state: el.dataset.pose,
            transform: getComputedStyle(el.firstElementChild!).transform,
          })),
        );
      }
      await info.attach("poses", { body: JSON.stringify(trace), contentType: "application/json" });
      expect(trace.map((t) => t.state)).toEqual([
        "engaged",
        "engaged",
        "engaged",
        "pressed",
        "engaged",
        "idle",
      ]);
      await expect(button).toHaveAttribute("data-count", "1");
      const lift = page.getByRole("button", { name: "Learn more", exact: true });
      const reverse = await lift.evaluate((el) => {
        const child = el.firstElementChild!;
        el.dispatchEvent(
          new PointerEvent("pointerenter", { isPrimary: true, pointerType: "mouse" }),
        );
        const current = child.getAnimations()[0]!;
        current.pause();
        current.currentTime = 75;
        const midway = getComputedStyle(child).transform;
        el.dispatchEvent(
          new PointerEvent("pointerleave", { isPrimary: true, pointerType: "mouse" }),
        );
        const active = child.getAnimations();
        active[0]!.pause();
        active[0]!.currentTime = 0;
        return { midway, after: getComputedStyle(child).transform, count: active.length };
      });
      expect(reverse).toEqual({
        midway: "matrix(1.02, 0, 0, 1.02, 0, -3)",
        after: reverse.midway,
        count: 1,
      });
      const before = await button.boundingBox();
      const burst = () =>
        button.evaluate(async (el) => {
          const visual = el.firstElementChild!;
          let writes = 0;
          const observer = new MutationObserver((records) => (writes += records.length));
          observer.observe(visual, { attributes: true, attributeFilter: ["style"] });
          for (let i = 0; i < 100; i++)
            el.dispatchEvent(
              new PointerEvent("pointermove", {
                pointerType: "mouse",
                isPrimary: true,
                clientX: 9999,
              }),
            );
          await new Promise(requestAnimationFrame);
          observer.disconnect();
          return { writes, x: getComputedStyle(visual).translate };
        });
      expect(await burst()).toEqual({ writes: 1, x: "12px -12px" });
      expect(await button.boundingBox()).toEqual(before);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(button.locator("span")).toHaveCSS("translate", "none");
      expect(await burst()).toEqual({ writes: 0, x: "none" });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const drag = page.getByRole("button", { name: "Next slide", exact: true });
      await drag.evaluate((el) =>
        el.addEventListener(
          "ms-swipe",
          (e) =>
            (el.dataset.swipes = (el.dataset.swipes ?? "") + (e as CustomEvent).detail.direction),
        ),
      );
      await drag.press("ArrowRight");
      await expect(drag).toHaveAttribute("data-swipes", "1");
      await drag.hover();
      await drag.evaluate((el) =>
        el.addEventListener(
          "gotpointercapture",
          (e) => (el.dataset.pointer = String((e as PointerEvent).pointerId)),
          { once: true },
        ),
      );
      await page.mouse.down();
      const rect = (await drag.boundingBox())!;
      await page.mouse.move(rect.x + rect.width / 2 + 80, rect.y + rect.height / 2);
      await expect(drag.locator("span")).toHaveCSS("translate", "12px");
      await drag.evaluate((el) => el.releasePointerCapture(Number(el.dataset.pointer)));
      await page.mouse.move(rect.x + rect.width / 2 + 85, rect.y + rect.height / 2);
      await expect(drag.locator("span")).toHaveCSS("translate", "none");
      await page.mouse.up();
      await expect(drag).toHaveAttribute("data-swipes", "1");
      for (const cancel of [true, false]) {
        await drag.hover();
        await page.mouse.down();
        const r = (await drag.boundingBox())!;
        await page.mouse.move(r.x + r.width / 2 + 70, r.y + r.height / 2);
        if (cancel) await page.keyboard.press("Escape");
        await page.mouse.up();
        await expect(drag).toHaveAttribute("data-swipes", cancel ? "1" : "11");
      }
      expect(errors).toEqual([]);
    },
  );
}

for (const colorScheme of ["light", "dark"] as const)
  test("Keyboard preview, apply and undo at 1024 · " + colorScheme, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await open(page);
    await page
      .getByRole("navigation", { name: "Layers" })
      .getByRole("button", { name: /^Magnetic/ })
      .click();
    const toggle = page.locator("summary").filter({ hasText: "Button behavior" });
    await toggle.press("Enter");
    const panel = page.getByRole("complementary", { name: "Inspector" });
    await panel.getByLabel("Behavior", { exact: true }).selectOption("dragY");
    await panel.getByRole("button", { name: "press", exact: true }).press("Enter");
    await expect(panel.getByText(/pressed · 0.96/)).toBeVisible();
    await panel.getByRole("button", { name: "Apply behavior" }).press("Enter");
    await expect(toggle).toHaveText(/Vertical swipe/);
    await expect(toggle).toBeFocused();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(toggle).toHaveText(/Magnetic/);
  });

test("binding validation is atomic and destroy preserves focus, other mounts and host animations", async ({
  page,
}) => {
  const { files } = await createDelivery(ProjectSchema.parse(source), vanilla, "binding");
  await page.route("https://host.test/**", (route) => {
    const file = files.find((f) => "/" + f.path === new URL(route.request().url()).pathname);
    return route.fulfill(
      file
        ? { body: file.contents, contentType: "text/javascript" }
        : { body: "<!doctype html><body></body>", contentType: "text/html" },
    );
  });
  await page.goto("https://host.test/");
  const result = await page.evaluate(async () => {
    const path = "/attach-motion.js";
    const { attachMotion } = await import(path);
    function buttons() {
      return Object.fromEntries(
        ["cta0", "cta1", "cta2"].map((id) => {
          const host = document.createElement("button");
          host.innerHTML = '<span data-ms-visual style="display:block">Press</span>';
          document.body.append(host);
          return [id, host] as const;
        }),
      );
    }
    const a = buttons(),
      b = buttons();
    const first = a.cta0!,
      last = a.cta2!.firstElementChild as HTMLElement;
    first.focus();
    const hostAnimation = first.animate([{ color: "red" }, { color: "blue" }], 30000);
    last.style.transform = "rotate(1deg)";
    const observer = new MutationObserver(() => {});
    observer.observe(document.body, { subtree: true, attributes: true });
    let rejected = false;
    try {
      attachMotion(a);
    } catch {
      rejected = true;
    }
    const writes = observer.takeRecords().length;
    observer.disconnect();
    last.style.transform = "";
    const peer = attachMotion(b);
    for (let i = 0; i < 5; i++) {
      const handle = attachMotion(a);
      first.dispatchEvent(
        new PointerEvent("pointermove", { pointerType: "mouse", isPrimary: true }),
      );
      handle.destroy();
      handle.destroy();
    }
    await new Promise(requestAnimationFrame);
    const remaining = document.querySelectorAll("[data-ms-owned]").length;
    peer.destroy();
    return {
      rejected,
      writes,
      remaining,
      focused: document.activeElement === first,
      animations: document.getAnimations().length,
      playing: hostAnimation.playState,
      travel: getComputedStyle(first.firstElementChild!).translate,
    };
  });
  expect(result).toEqual({
    rejected: true,
    writes: 0,
    remaining: 3,
    focused: true,
    animations: 1,
    playing: "running",
    travel: "none",
  });
});

test("React standalone compiles, mounts and handles vertical swipe", async ({ page }, info) => {
  const root = info.outputPath("standalone");
  const project = ProjectSchema.parse(source);
  project.elements[2]!.behavior!.preset = "dragY";
  const { files } = exportProject(project, react);
  for (const file of files) {
    const path = join(root, file.path);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, file.contents);
  }
  execFileSync("node_modules/.bin/tsc", ["-p", root, "--noEmit"]);
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "error",
    server: { host: "127.0.0.1", port: 0 },
    cacheDir: join(root, ".vite"),
  });
  try {
    await server.listen();
    await page.goto(server.resolvedUrls!.local[0]!);
    const button = page.getByRole("button", { name: "Next slide" });
    await expect(button.locator("[data-ms-owned]")).toHaveCount(1);
    await button.evaluate((el) =>
      el.addEventListener("ms-swipe", (e) => (el.dataset.axis = (e as CustomEvent).detail.axis)),
    );
    await button.press("ArrowUp");
    await expect(button).toHaveAttribute("data-axis", "y");
  } finally {
    await server.close();
  }
});
