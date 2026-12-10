import { TOUR_PROJECTS } from "@motion-studio/fixtures";
import { expect, test, type Page } from "@playwright/test";
import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  BUILD,
  expectAroundProgress,
  expectEnd,
  ORIGIN,
  referenceAt,
  rendered,
  scrollToPin,
  scrollToProgress,
  serve,
  SNAPSHOTS,
  staticStyles,
  type Ends,
  type Interaction,
  type Values,
} from "../support/exports";
import { selectTargets } from "../support/matrix";

/**
 * Runs every export target of every sample in a real browser, with nothing from Motion Studio
 * loaded: each framework's stylings × 2 engines × 2 languages. The build-free Vanilla exports
 * are served straight from the exporters' committed snapshots; every other target is the same
 * snapshot type-checked and built by global-setup.ts, and its dist/ is served. CDN requests are
 * answered from installed packages, so nothing touches the network. Each export must finish at
 * the reference engine's end state.
 */
const SAMPLES = [
  "hero-entrance",
  "product-card",
  "loading-dots",
  "event-ticket",
  "pricing-card",
  "scroll-story",
  "shape-shift",
] as const;
type Engine = "gsap" | "motion" | "waapi" | "keyframes";
type Target = { id: string; engine: Engine; buildFree: boolean };
// E2E_MATRIX=pairwise runs a set of targets that puts every pair of choices together (ADR 0020).
const TARGETS: Target[] = selectTargets(readdirSync(join(SNAPSHOTS, "hero-entrance"))).map(
  (id) => ({
    id,
    engine: id.includes("-gsap-")
      ? "gsap"
      : id.includes("-waapi-")
        ? "waapi"
        : id.includes("-keyframes-")
          ? "keyframes"
          : "motion",
    buildFree: id.startsWith("vanilla-css-") && id.endsWith("-js"),
  }),
);

/**
 * The feature tour (ADR 0024) runs lighter: each sample as a build-free Vanilla page for every
 * engine, exported fresh by global-setup.ts into .build/tour/.
 */
const TOUR = Object.keys(TOUR_PROJECTS);
const TOUR_TARGETS = TARGETS.filter((target) => target.buildFree);
const isTour = (sample: string) => TOUR.includes(sample);
const targetsFor = (sample: string) => (isTour(sample) ? TOUR_TARGETS : TARGETS);

/** Where each target serves a sample from. */
const dirFor = (sample: string, target: Target) =>
  isTour(sample)
    ? join(BUILD, "tour", sample, target.id)
    : target.buildFree
      ? join(SNAPSHOTS, sample, target.id)
      : join(BUILD, "projects", sample, target.id, "dist");

let ends: Ends;
/** Under reduced motion, scroll timelines show their end at once, so those elements finish too. */
let reducedEnds: Record<string, Record<string, Values>>;
test.beforeAll(async () => {
  ends = JSON.parse(await readFile(join(BUILD, "expected-ends.json"), "utf8"));
  const all: Record<string, { trigger: { type: string }; end: Record<string, Values> }[]> =
    JSON.parse(await readFile(join(BUILD, "expected-interactions.json"), "utf8"));
  reducedEnds = Object.fromEntries(
    Object.entries(ends).map(([sample, end]) => [
      sample,
      Object.assign(
        { ...end.values },
        ...(all[sample] ?? [])
          .filter((i) => i.trigger.type === "scroll" || i.trigger.type === "pin")
          .map((i) => i.end),
      ),
    ]),
  );
});

for (const sample of [...SAMPLES, ...TOUR]) {
  for (const target of targetsFor(sample)) {
    const dir = dirFor(sample, target);

    test.describe(`Exported ${sample} · ${target.id}`, () => {
      test("runs standalone with no errors and finishes at the reference end state", async ({
        page,
      }) => {
        const errors = await serve(page, dir);
        await page.goto(`${ORIGIN}/index.html`);
        await page.waitForTimeout(ends[sample]!.duration);
        // A busy machine can drop frames, so give the last one a moment to land.
        await expect(async () => expectEnd(page, ends[sample]!.values)).toPass({ timeout: 5000 });
        expect(errors).toEqual([]);
      });

      test("shows the end state at once under reduced motion", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await serve(page, dir);
        await page.goto(`${ORIGIN}/index.html`);
        await page.waitForTimeout(250);
        await expectEnd(page, reducedEnds[sample]!);
      });
    });
  }
}

for (const sample of [...SAMPLES, ...TOUR]) {
  test.describe(`Exported ${sample} · static styles`, () => {
    let baseline: Record<string, Record<string, string>>;
    test.beforeAll(async ({ browser }) => {
      const page = await browser.newPage({ reducedMotion: "reduce" });
      await serve(
        page,
        dirFor(
          sample,
          TARGETS.find((t) => t.id === "vanilla-css-gsap-js")!,
        ),
      );
      await page.goto(`${ORIGIN}/index.html`);
      baseline = await staticStyles(page);
      await page.close();
    });

    for (const target of targetsFor(sample).filter((t) => t.id !== "vanilla-css-gsap-js")) {
      test(`${target.id} renders like the plain CSS export`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await serve(page, dirFor(sample, target));
        await page.goto(`${ORIGIN}/index.html`);
        expect(await staticStyles(page)).toEqual(baseline);
      });
    }
  });
}

/**
 * Hover and click timelines in every export: hover plays to the end and leaving plays back,
 * a click plays forward and the next click plays back, and Enter presses a click target too.
 * Under reduced motion each jumps to its end at once.
 */
for (const sample of [...SAMPLES, ...TOUR]) {
  test.describe(`Exported ${sample} · interactions`, () => {
    let interactions: Interaction[] = [];
    test.beforeAll(async () => {
      interactions = JSON.parse(await readFile(join(BUILD, "expected-interactions.json"), "utf8"))[
        sample
      ];
    });

    for (const target of targetsFor(sample)) {
      test(`${target.id}: hover and click timelines play and reverse`, async ({ page }) => {
        test.skip(interactions.length === 0, "this sample has no interactions");
        const errors = await serve(page, dirFor(sample, target));
        const settle = async (expected: Record<string, Values>) =>
          expect(async () => expectEnd(page, expected)).toPass({ timeout: 5000 });

        // Each interaction on a fresh page: hovering one layer scrolls the page, which can play
        // another's in-view timeline.
        for (const interaction of interactions) {
          await page.goto(`${ORIGIN}/index.html`);
          await page.waitForTimeout(ends[sample]!.duration);
          const node = page.locator(
            "target" in interaction.trigger
              ? `[data-ms-id="${interaction.trigger.target}"]`
              : "[data-ms-pin]",
          );
          await settle(interaction.start);
          if (interaction.trigger.type === "hover") {
            await node.hover();
            await page.waitForTimeout(interaction.duration);
            await settle(interaction.end);
            await page.mouse.move(1, 1);
            await page.waitForTimeout(interaction.duration);
            await settle(interaction.start);
          } else if (interaction.trigger.type === "scroll") {
            // Progress follows the scroll: part-way, then past the end, then back to the top.
            const middle = await scrollToProgress(page, interaction.trigger, 0.4);
            await expect(async () =>
              expectAroundProgress(page, sample, interaction, middle),
            ).toPass({ timeout: 5000 });
            const past = await scrollToProgress(page, interaction.trigger, 1.2);
            await settle(referenceAt(sample, interaction, past));
            await page.evaluate(() => window.scrollTo(0, 0));
            await settle(interaction.start);
          } else if (interaction.trigger.type === "pin") {
            // Part-way the stage stays at the window's top while the timeline plays; then past it.
            const middle = await scrollToPin(page, 0.4);
            expect(Math.abs(middle.stageTop), "pinned stage top").toBeLessThanOrEqual(1);
            await settle(referenceAt(sample, interaction, middle.progress));
            const past = await scrollToPin(page, 1.2);
            await settle(referenceAt(sample, interaction, past.progress));
            await page.evaluate(() => window.scrollTo(0, 0));
            await settle(interaction.start);
          } else if (interaction.trigger.type === "view") {
            await node.scrollIntoViewIfNeeded();
            await page.waitForTimeout(interaction.duration);
            await settle(interaction.end);
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.waitForTimeout(interaction.duration);
            await settle(interaction.trigger.once ? interaction.end : interaction.start);
          } else {
            await expect(node).toHaveAttribute("role", "button");
            if (interaction.trigger.type !== "click") continue;
            await node.click();
            await page.waitForTimeout(interaction.duration);
            await settle(interaction.end);
            if (interaction.trigger.action !== "restart") {
              await node.click();
              await page.waitForTimeout(interaction.duration);
              await settle(interaction.start);
              // The keyboard presses it too.
              await node.focus();
              await page.keyboard.press("Enter");
              await page.waitForTimeout(interaction.duration);
              await settle(interaction.end);
            }
          }
        }
        expect(errors).toEqual([]);
      });

      test(`${target.id}: interactions jump to their end under reduced motion`, async ({
        page,
      }) => {
        test.skip(interactions.length === 0, "this sample has no interactions");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await serve(page, dirFor(sample, target));
        for (const interaction of interactions) {
          await page.goto(`${ORIGIN}/index.html`);
          await page.waitForTimeout(250);
          const node = page.locator(
            "target" in interaction.trigger
              ? `[data-ms-id="${interaction.trigger.target}"]`
              : "[data-ms-pin]",
          );
          // A scroll or pinned timeline shows its end at once, without scrolling.
          if (interaction.trigger.type === "scroll" || interaction.trigger.type === "pin") {
            await expectEnd(page, interaction.end);
            continue;
          }
          if (interaction.trigger.type === "hover") await node.hover();
          else if (interaction.trigger.type === "view") await node.scrollIntoViewIfNeeded();
          else await node.click();
          await page.waitForTimeout(150);
          await expectEnd(page, interaction.end);
          if (interaction.trigger.type === "view" && interaction.trigger.once) continue;
          if (interaction.trigger.type === "hover") await page.mouse.move(1, 1);
          else if (interaction.trigger.type === "view")
            await page.evaluate(() => window.scrollTo(0, 0));
          else await node.click();
          await page.waitForTimeout(150);
          await expectEnd(page, interaction.start);
        }
      });
    }
  });
}

/** Seek a Vanilla export's own `timeline` export, whichever engine made it. */
async function seekVanilla(page: Page, engine: Engine, seconds: number) {
  await page.evaluate(
    async ({ engine, seconds }) => {
      if (engine === "keyframes") {
        // CSS keyframes: the load timeline is the CSS animations whose names say "load"; there
        // may be no script.
        for (const animation of document.getAnimations()) {
          if (!(animation instanceof CSSAnimation) || !animation.animationName.includes("-load-"))
            continue;
          animation.pause();
          animation.currentTime = seconds * 1000;
        }
        return;
      }
      const { timeline } = await import("/animation.js" as string);
      if (engine === "gsap") {
        timeline.pause().seek(seconds);
      } else if (engine === "waapi") {
        // A Web Animations timeline seeks in milliseconds, at once.
        timeline.pause();
        timeline.seek(seconds * 1000);
      } else {
        timeline.pause();
        timeline.time = seconds;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
    },
    { engine, seconds },
  );
  return rendered(page, ["headline", "orb", "cta"]);
}

for (const engine of ["gsap", "motion", "waapi", "keyframes"] as const) {
  test(`Hero entrance · vanilla-css-${engine}-js starts hidden and matches the reference midway`, async ({
    page,
  }) => {
    await serve(page, join(SNAPSHOTS, "hero-entrance", `vanilla-css-${engine}-js`));
    await page.goto(`${ORIGIN}/index.html`);

    const start = await seekVanilla(page, engine, 0);
    expect(start.headline!.opacity).toBe(0);
    expect(start.headline!.y).toBeCloseTo(48, 1);
    expect(start.orb!.opacity).toBe(0);

    // 0.65 s is halfway through the y segment (0.25–1.05 s); the reference eases 48 px to ≈3 px.
    const mid = await seekVanilla(page, engine, 0.65);
    expect(mid.headline!.y).toBeGreaterThan(1);
    expect(mid.headline!.y).toBeLessThan(6);

    // Halfway through the fill crossfade, sRGB mixing gives ≈ rgb(139, 63, 38); linear light
    // would be visibly lighter.
    const fill = await seekVanilla(page, engine, 1.35);
    [139, 63, 38].forEach((channel, c) =>
      expect(Math.abs(fill.cta!.fill[c]! - channel)).toBeLessThanOrEqual(3),
    );
  });
}
