import { expect, test } from "@playwright/test";
import { effectsScene } from "@motion-studio/fixtures";
import { exportProject } from "@motion-studio/exporters";
import { readFile, writeFile } from "node:fs/promises";
import { loadProject } from "@motion-studio/core";

for (const engine of ["waapi", "keyframes"] as const)
  test("computed effects, pixels and reduced pose · " + engine, async ({ page }, info) => {
    const { files } = exportProject(effectsScene(), {
      engine,
      framework: "vanilla",
      styling: "css",
      language: "js",
    });
    await page.setViewportSize({ width: 800, height: 600 });
    await page.route("https://effects.test/**", (route) => {
      const file = files.find((f) => f.path === new URL(route.request().url()).pathname.slice(1));
      return file
        ? route.fulfill({
            body: file.contents,
            contentType: file.path.endsWith(".js")
              ? "text/javascript"
              : file.path.endsWith(".css")
                ? "text/css"
                : "text/html",
          })
        : route.abort();
    });
    await page.goto("https://effects.test/index.html");
    const stage = page.locator("[data-ms-stage]");
    for (const ms of [0, 200, 400, 600, 800]) {
      const values = await page.evaluate(async (time) => {
        for (const a of document.getAnimations()) {
          a.pause();
          await a.ready;
          a.currentTime = time;
        }
        const style = (id: string) =>
          getComputedStyle(document.querySelector('[data-ms-id="' + id + '"]')!);
        const card = style("card");
        return {
          clip: style("product").clipPath,
          radius: card.borderTopLeftRadius,
          polygon: card.clipPath,
          shadow: card.boxShadow,
          gradient: card.backgroundImage,
          filter: style("title").filter,
          stroke: getComputedStyle(document.querySelector("path")!).strokeWidth,
        };
      }, ms);
      expect(values.clip).toBe(
        "circle(" +
          (ms * 250) / 800 +
          "px at " +
          (40 + Math.min(400, ms) / 40) +
          "% " +
          (60 - Math.min(400, ms) / 40) +
          "%)",
      );
      expect(values.radius).toBe(ms / 25 + "px");
      expect(values.stroke.replace(/^calc\((.+)\)$/, "$1")).toBe(2 + ms / 100 + "px");
      expect(values.filter).toBe(
        "blur(" + (8 - ms / 100) + "px) contrast(" + (0.5 + ms / 800) + ")",
      );
      expect(values.polygon).toContain("polygon(");
      expect(values.gradient).toContain("linear-gradient");
      expect(values.shadow).not.toBe("none");
      const shot = await stage.screenshot();
      const path = info.outputPath(engine + "-" + ms + ".png");
      await writeFile(path, shot);
      await info.attach(engine + "-" + ms, { path, contentType: "image/png" });
      const pixels = await page.evaluate(
        async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          const canvas = document.createElement("canvas");
          canvas.width = 800;
          canvas.height = 600;
          const context = canvas.getContext("2d")!;
          context.drawImage(img, 0, 0);
          return [
            [200, 150],
            [5, 5],
            [390, 290],
            [120, 150],
            [320, 150],
            [360, 150],
          ].map(([x, y]) => context.getImageData(x!, y!, 1, 1).data[0] === 20);
        },
        "data:image/png;base64," + shot.toString("base64"),
      );
      if (ms === 400) expect(pixels).toEqual([true, false, false, true, true, false]);
      if (ms === 800) expect(pixels).toEqual(Array(6).fill(true));
      if (ms === 0) expect(pixels).toEqual(Array(6).fill(false));
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await expect(page.locator('[data-ms-id="title"]')).toHaveCSS(
      "filter",
      "blur(0px) contrast(1.5)",
    );
    await expect(page.locator('[data-ms-id="title"]')).toHaveCSS(
      "clip-path",
      "inset(0px 0% 0px 0px)",
    );
  });

for (const colorScheme of ["dark", "light"] as const)
  test("preview and undo a reveal · " + colorScheme, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 760 });
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const chooser = page.waitForEvent("filechooser");
    await button("Open").click();
    const doc = effectsScene();
    doc.timelines[0]!.tracks = [];
    await (
      await chooser
    ).setFiles({
      name: "card.motionstudio.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(doc)),
    });
    await page
      .getByRole("navigation", { name: "Layers" })
      .getByRole("button", { name: /^Product/ })
      .click();
    const toggle = page.getByText("Visual effects", { exact: true });
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("400 ms · 125 px radius")).toBeVisible();
    await button("Apply effect").click();
    const save = async () => {
      const download = page.waitForEvent("download");
      await button("Save").click();
      const result = loadProject(JSON.parse(await readFile(await (await download).path(), "utf8")));
      if (!result.ok) throw result.error;
      return result.project.timelines[0]!.tracks;
    };
    expect(await save()).toMatchObject([
      { property: "maskRadius", keyframes: [{ v: 0 }, { v: 250 }] },
    ]);
    await page.keyboard.press((process.platform === "darwin" ? "Meta" : "Control") + "+z");
    expect(await save()).toEqual([]);
  });

test("measure painting twenty static and masked cards", async ({ page }, info) => {
  const cdp = await page.context().newCDPSession(page);
  const samples = [];
  for (const masked of [false, true]) {
    await page.setContent(
      '<main style="display:grid;grid-template-columns:repeat(5,140px)">' +
        '<div style="width:136px;height:96px;background:#4081ed"></div>'.repeat(20) +
        "</main>",
    );
    const trace: { name: string; dur?: number }[] = [];
    const collect = ({ value }: { value: Record<string, unknown>[] }) => {
      for (const entry of value)
        if (typeof entry.name === "string")
          trace.push({ name: entry.name, dur: Number(entry.dur ?? 0) });
    };
    cdp.on("Tracing.dataCollected", collect);
    await cdp.send("Tracing.start", {
      categories: "devtools.timeline",
      transferMode: "ReportEvents",
    });
    await page.evaluate(async (moving) => {
      const cards = document.querySelectorAll("main div");
      for (let i = 0; i <= 30; i++) {
        await new Promise(requestAnimationFrame);
        for (const card of cards)
          (card as HTMLElement).style.clipPath = moving
            ? "circle(" + i * 3 + "px at 50% 50%)"
            : "none";
      }
    }, masked);
    const done = new Promise<void>((resolve) =>
      cdp.once("Tracing.tracingComplete", () => resolve()),
    );
    await cdp.send("Tracing.end");
    await done;
    cdp.off("Tracing.dataCollected", collect);
    const paints = trace.filter((e) => e.name === "Paint" && e.dur);
    samples.push({
      masked,
      paints: paints.length,
      paintMs: paints.reduce((sum, e) => sum + e.dur!, 0) / 1000,
      layouts: trace.filter((e) => e.name === "Layout").length,
    });
  }
  await cdp.detach();
  const data = JSON.stringify(samples);
  console.log("Paint sample", data);
  await info.attach("Paint measurements", { body: data, contentType: "application/json" });
});
