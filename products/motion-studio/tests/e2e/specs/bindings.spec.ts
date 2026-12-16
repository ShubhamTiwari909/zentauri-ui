import { expect, test } from "@playwright/test";
import { writeFile, readFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createServer } from "vite";
import { createDelivery } from "@motion-studio/exporters";
import { card, react, serveBinding, vanilla } from "../support/inspection";

test("two mounts preserve native focus, actions and unrelated animations", async ({ page }) => {
  await serveBinding(page);
  const button = page.getByRole("button", { name: "Reserve a seat" });
  await button.focus();
  await button.press("Enter");
  const initial = await button.elementHandle();
  await page.evaluate(() => {
    const first = document.getElementById("card")!;
    first.animate([{ color: "red" }, { color: "blue" }], { duration: 30000 });
    for (let i = 0; i < 2; i++) document.getElementById("mount")!.click();
    first.style.borderRadius = "22px";
  });
  await expect(button).toBeFocused();
  expect(await button.evaluate((el, original) => el === original, initial)).toBe(true);
  expect(await button.evaluate((el) => el.getAnimations().length)).toBe(3);
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++) document.getElementById("stop")!.click();
  });
  expect(await button.evaluate((el) => el.getAnimations().length)).toBe(1);
  expect(
    await page
      .locator("#other")
      .evaluate(
        (el) =>
          el.getAnimations().every((a) => a.playState !== "idle") &&
          el.getAnimations().length === 2,
      ),
  ).toBe(true);
  await expect(button).toHaveCSS("border-radius", "22px");
  await button.press("Enter");
  await expect(page.getByRole("status")).toHaveText("2 actions");
  await page.goto("about:blank");
});
test("rejects missing, duplicate and competing wrappers before any animation", async ({ page }) => {
  const project = card();
  project.elements.push({ ...project.elements[0]!, id: "other" });
  project.timelines[0]!.tracks.push({
    ...project.timelines[0]!.tracks[0]!,
    target: "other",
    id: "move",
  });
  const delivery = await createDelivery(project, vanilla, "binding");
  await page.route("**/*", (r) =>
    r.request().url().endsWith(".js")
      ? r.fulfill({ contentType: "text/javascript", body: delivery.files[0]!.contents })
      : r.fulfill({ contentType: "text/html", body: "<button>A</button><button>B</button>" }),
  );
  await page.goto("https://host.invalid/");
  const errors = await page.evaluate(async () => {
    const path = "/runtime.js";
    const { attachMotion } = await import(/* @vite-ignore */ path);
    const [card, other] = document.querySelectorAll("button");
    other!.style.transform = "scale(1.1)";
    return [undefined, card, other].map((node) => {
      try {
        attachMotion({ card, other: node });
        return "unexpected";
      } catch (error) {
        return String(error);
      }
    });
  });
  expect(errors).toEqual([
    expect.stringMatching(/other.*missing/),
    expect.stringMatching(/other.*duplicate/),
    expect.stringMatching(/other.*transform/),
  ]);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});
import { BehaviorSchema } from "@motion-studio/core";
for (const interactive of [false, true])
  test(
    "React development StrictMode cleans up on navigation and remount · " +
      (interactive ? "native" : "load"),
    async ({ page }, info) => {
      const root = info.outputPath("react");
      await mkdir(root, { recursive: true });
      const project = card();
      if (interactive) {
        project.elements[0]!.behavior = BehaviorSchema.parse({ version: 1, preset: "press" });
        project.timelines = [];
      }
      const bundle = await createDelivery(project, react, "binding");
      for (const file of bundle.files) await writeFile(join(root, file.path), file.contents);
      const example = await readFile("../../examples/react-app/binding/Button.tsx", "utf8");
      await writeFile(
        join(root, "Button.tsx"),
        example
          .replace(
            "Reserve a seat",
            interactive
              ? '<span style={{display:"block"}} data-ms-visual="">Reserve a seat</span>'
              : "Reserve a seat",
          )
          .replace("useRef }", "useRef, useState }")
          .replace("useMotion({ card });", "useMotion({ card }); const [key,swap]=useState(0);")
          .replace("<button ref=", "<button key={key} onDoubleClick={()=>swap(key+1)} ref="),
      );
      await writeFile(
        join(root, "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            jsx: "react-jsx",
            target: "ES2022",
            module: "ESNext",
            moduleResolution: "bundler",
            strict: true,
            skipLibCheck: true,
            noEmit: true,
          },
          include: ["*.tsx", "*.ts"],
        }),
      );
      execFileSync("node_modules/.bin/tsc", ["-p", root]);
      await writeFile(
        join(root, "index.html"),
        '<div id="root"></div><script type="module" src="/host.tsx"></script>',
      );
      await writeFile(
        join(root, "host.tsx"),
        `
 import {StrictMode,useState} from "react";
 import {createRoot} from "react-dom/client";
 import {ReserveButton} from "./Button";
 function App(){
 const [open,setOpen]=useState(true);
 return open?<ReserveButton onReserve={()=>setOpen(false)}/>:<button onClick={()=>setOpen(true)}>Back</button>
 }
 createRoot(document.getElementById("root")!).render(<StrictMode><App/></StrictMode>);`,
      );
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
        const button = page.getByRole("button", { name: "Reserve a seat" });
        const count = (el: Element, behavior: boolean) =>
          behavior ? el.querySelectorAll("[data-ms-owned]").length : el.getAnimations().length;
        const mounted = interactive ? 1 : 2;
        const original = await button.elementHandle();
        expect(await original!.evaluate(count, interactive)).toBe(mounted);
        await button.dispatchEvent("dblclick");
        await expect.poll(() => original!.evaluate(count, interactive)).toBe(0);
        expect(await button.evaluate(count, interactive)).toBe(mounted);
        const replacement = await button.elementHandle();
        await button.press("Enter");
        await expect(page.getByText("Back")).toBeVisible();
        expect(await replacement!.evaluate(count, interactive)).toBe(0);
        await page.getByText("Back").click();
        expect(await button.evaluate(count, interactive)).toBe(mounted);
      } finally {
        await server.close();
      }
    },
  );

test("keyboard review at the minimum editor width and explicit fallback", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await (
    await chooser
  ).setFiles({
    name: "button.motionstudio.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(card(400))),
  });
  await expect(page.getByText("button.motionstudio.json")).toBeVisible();
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const panel = page.getByRole("complementary", { name: /Export/ });
  const zip = panel.getByRole("button", { name: /Download ZIP/ });
  await panel.getByText("Binding · experimental").click();
  await expect(panel.getByRole("alert")).toContainText("WAAPI");
  await expect(zip).toBeDisabled();
  await panel.getByText("Web Animations", { exact: true }).click();
  await panel.getByText(/Responsive review/).click();
  await panel.getByText("1440 px", { exact: true }).click();
  const issue = panel.getByRole("button", { name: /375 px.*may clip/ });
  await issue.focus();
  await page.keyboard.press("Enter");
  await expect(panel.getByRole("button", { name: "375 px", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await panel.getByLabel("Reduced motion", { exact: true }).check();
  await expect(zip).toBeEnabled();
  await panel.getByText("Standalone", { exact: true }).click();
  await expect(panel.getByRole("tab", { name: "index.html" })).toBeVisible();
});
