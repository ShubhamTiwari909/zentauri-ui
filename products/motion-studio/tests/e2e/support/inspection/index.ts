import button from "../../../../examples/static-site/button.motionstudio.json" with { type: "json" };
import { ProjectSchema } from "@motion-studio/core";
import { createDelivery, type ExportOptions } from "@motion-studio/exporters";
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
export const vanilla: ExportOptions = {
  framework: "vanilla",
  styling: "css",
  engine: "waapi",
  language: "js",
};
export const react: ExportOptions = { ...vanilla, framework: "react", language: "ts" };
export function card(width = 160) {
  const source = ProjectSchema.parse(button);
  source.elements[0]!.frame.width = width;
  return source;
}
export async function serveBinding(page: Page, wrongEase = false) {
  const delivery = await createDelivery(card(), vanilla, "binding");
  const runtime = delivery.files[0]!.contents;
  const html = await readFile("../../examples/static-site/binding.html", "utf8");
  await page.route("**/*", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/attach-motion.js")
      return route.fulfill({
        contentType: "text/javascript",
        body: wrongEase ? runtime.replace(/cubic-bezier\([^)]+\)/g, "linear") : runtime,
      });
    return route.fulfill({
      contentType: "text/html",
      body: wrongEase ? "<!doctype html><body></body>" : html,
    });
  });
  await page.goto("https://binding.invalid/");
  return delivery;
}
