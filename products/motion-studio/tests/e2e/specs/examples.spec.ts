import { expect, test, type Page } from "@playwright/test";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  BUILD,
  expectAroundProgress,
  expectEnd,
  ORIGIN,
  referenceAt,
  root,
  scrollToProgress,
  serve,
  SNAPSHOTS,
  staticStyles,
  type Ends,
  type Interaction,
  type Values,
} from "../support/exports";

/**
 * The examples in examples/: ordinary sites that use an exported animation as the export's README
 * says to. Each site has its own stylesheet with element selectors, so these tests check that the
 * animation renders exactly as on the export's own page, plays to the reference engine's values,
 * and leaves the page around it alone. global-setup.ts builds the React, Vue, Svelte and Astro
 * examples.
 */
const EXAMPLES = [
  { name: "static-site", sample: "hero-entrance", dir: join(root, "examples/static-site") },
  { name: "react-app", sample: "pricing-card", dir: join(root, "examples/react-app/dist") },
  { name: "astro-site", sample: "scroll-story", dir: join(root, "examples/astro-site/dist") },
  { name: "vue-app", sample: "event-ticket", dir: join(root, "examples/vue-app/dist") },
  { name: "svelte-app", sample: "product-card", dir: join(root, "examples/svelte-app/dist") },
] as const;

let ends: Ends;
let interactions: Record<string, Interaction[]>;
test.beforeAll(async () => {
  ends = JSON.parse(await readFile(join(BUILD, "expected-ends.json"), "utf8"));
  interactions = JSON.parse(await readFile(join(BUILD, "expected-interactions.json"), "utf8"));
});

/** The load animation's end, for the layers no interaction moves (those depend on the page). */
function loadEnd(sample: string): Record<string, Values> {
  const moved = new Set(interactions[sample]!.flatMap((i) => Object.keys(i.end)));
  return Object.fromEntries(Object.entries(ends[sample]!.values).filter(([id]) => !moved.has(id)));
}

const settle = (page: Page, expected: Record<string, Values>) =>
  expect(async () => expectEnd(page, expected)).toPass({ timeout: 5000 });

for (const example of EXAMPLES) {
  test.describe(`Example ${example.name}`, () => {
    test("plays the load animation to the reference end, with no errors", async ({ page }) => {
      const errors = await serve(page, example.dir);
      await page.goto(`${ORIGIN}/index.html`);
      await page.waitForTimeout(ends[example.sample]!.duration);
      await settle(page, loadEnd(example.sample));
      expect(errors).toEqual([]);
    });

    test("renders every layer as on the export's own page", async ({ page, browser }) => {
      // The plain CSS export, on the page it was exported with, is the baseline.
      const own = await browser.newPage({ reducedMotion: "reduce" });
      await serve(own, join(SNAPSHOTS, example.sample, "vanilla-css-gsap-js"));
      await own.goto(`${ORIGIN}/index.html`);
      const baseline = await staticStyles(own);
      await own.close();

      await page.emulateMedia({ reducedMotion: "reduce" });
      await serve(page, example.dir);
      await page.goto(`${ORIGIN}/index.html`);
      expect(await staticStyles(page)).toEqual(baseline);
      // The stage keeps the artboard's size, whatever the site does to its sections.
      const stage = await page.locator("[data-ms-stage]").boundingBox();
      expect(stage).toMatchObject({ width: 1440, height: 900 });
    });
  });
}

test("the static site keeps its own layout around the animation", async ({ page }) => {
  await serve(page, EXAMPLES[0].dir);
  await page.goto(`${ORIGIN}/index.html`);
  // The export's page rules (a centred grid body) stayed on the export's own page.
  expect(await page.evaluate(() => getComputedStyle(document.body).display)).toBe("block");
  await expect(page.locator(".site-header")).toHaveCSS("display", "flex");
  expect((await page.locator(".site-header").boundingBox())!.y).toBe(0);
});

test("the React app plays hover, and replays the card when it mounts again", async ({ page }) => {
  const sample = "pricing-card";
  const errors = await serve(page, EXAMPLES[1].dir);
  await page.goto(`${ORIGIN}/index.html`);
  await page.waitForTimeout(ends[sample]!.duration);
  await settle(page, loadEnd(sample));

  const lift = interactions[sample]!.find((i) => i.trigger.type === "hover")!;
  if (lift.trigger.type !== "hover") throw new Error("Pricing card has no hover timeline");
  await page.locator(`[data-ms-id="${lift.trigger.target}"]`).hover();
  await page.waitForTimeout(lift.duration);
  await settle(page, lift.end);
  await page.mouse.move(1, 1);

  // Switching view unmounts the card; switching back mounts it and the load plays again.
  await page.getByRole("button", { name: "Compare plans" }).click();
  await expect(page.locator("[data-ms-stage]")).toHaveCount(0);
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByRole("button", { name: "The Studio plan" }).click();
  await expect(page.locator("[data-ms-stage]")).toHaveCount(1);
  await page.waitForTimeout(ends[sample]!.duration);
  await settle(page, loadEnd(sample));
  expect(errors).toEqual([]);
});

// Vue and Svelte components play once mounted and stop when they go (the "mount" runtime, ADR 0021).
for (const [index, away, back] of [
  [3, "Event details", "Your ticket"],
  [4, "Specifications", "Product"],
] as const) {
  const example = EXAMPLES[index];
  test(`the ${example.name} example stops the animation on unmount and replays it on mount`, async ({
    page,
  }) => {
    const errors = await serve(page, example.dir);
    await page.goto(`${ORIGIN}/index.html`);
    await page.waitForTimeout(ends[example.sample]!.duration);
    await settle(page, loadEnd(example.sample));

    await page.getByRole("button", { name: away }).click();
    await expect(page.locator("[data-ms-stage]")).toHaveCount(0);
    await page.getByRole("button", { name: back }).click();
    await expect(page.locator("[data-ms-stage]")).toHaveCount(1);
    await page.waitForTimeout(ends[example.sample]!.duration);
    await settle(page, loadEnd(example.sample));
    expect(errors).toEqual([]);
  });
}

test("the Astro site plays its scroll and in-view timelines in the article", async ({ page }) => {
  const sample = "scroll-story";
  const errors = await serve(page, EXAMPLES[2].dir);
  await page.goto(`${ORIGIN}/index.html`);
  await page.waitForTimeout(ends[sample]!.duration);

  for (const interaction of interactions[sample]!) {
    if (interaction.trigger.type === "scroll") {
      const middle = await scrollToProgress(page, interaction.trigger, 0.4);
      await expect(async () => expectAroundProgress(page, sample, interaction, middle)).toPass({
        timeout: 5000,
      });
      const past = await scrollToProgress(page, interaction.trigger, 1.2);
      await settle(page, referenceAt(sample, interaction, past));
    } else if (interaction.trigger.type === "view") {
      await page.locator(`[data-ms-id="${interaction.trigger.target}"]`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(interaction.duration);
      await settle(page, interaction.end);
    }
  }
  expect(errors).toEqual([]);
});

/** The lines between an exported page's `<body>` tags, or of its import map. */
async function exportedPage(sample: string) {
  const html = await readFile(join(SNAPSHOTS, sample, "vanilla-css-gsap-js/index.html"), "utf8");
  const between = (start: RegExp, end: RegExp) => {
    const from = html.search(start);
    return html.slice(from, from + html.slice(from).search(end));
  };
  return {
    body: between(/<body>/, /<\/body>/).replace("<body>", ""),
    importMap: `${between(/<script type="importmap">/, /<\/script>/)}</script>`,
  };
}

test("two exports on one page keep their own styles and animations", async ({
  page,
  browser,
}, info) => {
  // Hero entrance, then Shape shift: before class names carried the project's name, Shape
  // shift's stage rule (sticky, for its pin) took over Hero entrance's stage, and their
  // backdrops shared one rule.
  const exports = [
    { sample: "hero-entrance", folder: "hero" },
    { sample: "shape-shift", folder: "shift" },
  ];
  const dir = info.outputPath("page");
  for (const { sample, folder } of exports) {
    await mkdir(join(dir, folder), { recursive: true });
    for (const file of ["styles.css", "animation.js"])
      await copyFile(join(SNAPSHOTS, sample, "vanilla-css-gsap-js", file), join(dir, folder, file));
  }
  const [hero, shift] = await Promise.all(exports.map(({ sample }) => exportedPage(sample)));
  // Shape shift's import map has everything Hero entrance's has, and ScrollTrigger.
  await writeFile(
    join(dir, "index.html"),
    [
      `<!doctype html><html lang="en"><head><meta charset="utf-8" />`,
      `<link rel="stylesheet" href="./hero/styles.css" />`,
      `<link rel="stylesheet" href="./shift/styles.css" />`,
      shift!.importMap,
      `<script type="module" src="./hero/animation.js"></script>`,
      `<script type="module" src="./shift/animation.js"></script>`,
      `</head><body>`,
      hero!.body,
      shift!.body,
      `</body></html>`,
    ].join("\n"),
  );

  for (const { sample } of exports) {
    const own = await browser.newPage({ reducedMotion: "reduce" });
    await serve(own, join(SNAPSHOTS, sample, "vanilla-css-gsap-js"));
    await own.goto(`${ORIGIN}/index.html`);
    const baseline = await staticStyles(own);
    await own.close();

    const together = await browser.newPage({ reducedMotion: "reduce" });
    await serve(together, dir);
    await together.goto(`${ORIGIN}/index.html`);
    expect(await staticStyles(together, sample), sample).toEqual(baseline);
    await together.close();
  }

  const errors = await serve(page, dir);
  await page.goto(`${ORIGIN}/index.html`);
  const stagePosition = (sample: string) =>
    page.locator(`[data-ms-stage="${sample}"]`).evaluate((node) => getComputedStyle(node).position);
  expect(await stagePosition("hero-entrance")).toBe("relative");
  expect(await stagePosition("shape-shift")).toBe("sticky");

  await page.waitForTimeout(Math.max(...exports.map(({ sample }) => ends[sample]!.duration)));
  for (const { sample } of exports) {
    await expect(async () => expectEnd(page, loadEnd(sample), sample)).toPass({ timeout: 5000 });
  }
  expect(errors).toEqual([]);
});
