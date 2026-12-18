import { expect, it } from "vitest";
import { chromium } from "playwright";
import { mkdtemp, writeFile, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ProjectSchema } from "@motion-studio/core";
import {
  mediaClock,
  mediaSource,
  frameName,
  rasterFrame,
  type MediaPlan,
} from "../../../exporters/src/media-plan";
import fixture from "../../../../examples/media-fixtures/slider.motionstudio.json" with { type: "json" };
const plan: MediaPlan = {
  version: 1,
  width: 640,
  height: 360,
  rangeMs: [0, 2000],
  fps: { num: 30, den: 1 },
  alpha: true,
  format: "png-sequence",
};
it("uses a half-open rational clock", () => {
  const clock = mediaClock({ ...plan, fps: { num: 30000, den: 1001 }, rangeMs: [100, 1101] });
  expect(clock.count).toBe(30);
  expect(clock.time(0)).toBe(100);
  expect(clock.time(29)).toBeLessThan(1101);
  expect(() => clock.time(30)).toThrow();
  expect(() => mediaClock({ ...plan, width: 1920, height: 1080, rangeMs: [0, 30000] })).toThrow(
    /pixels/,
  );
});
it.runIf(process.env.MOTION_STUDIO_INSPECT === "1")(
  "renders exactly 60 transparent frames and checks midpoint pixels",
  async () => {
    const source = mediaSource(ProjectSchema.parse(fixture));
    const browser = await chromium.launch({ channel: "chromium" });
    const dir = await mkdtemp(join(tmpdir(), "ms-frames-"));
    try {
      const page = await browser.newPage({ deviceScaleFactor: 1 });
      const clock = mediaClock(plan);
      expect(clock.time(59)).toBeCloseTo(1966.66667);
      for (let i = 0; i < clock.count; i++) {
        const frame = { plan, layers: [{ source: source(clock.time(i)), opacity: 1 }] };
        const png = await page.evaluate(rasterFrame, frame);
        await writeFile(join(dir, frameName(i)), Buffer.from(png, "base64"));
        if (i === 30) {
          expect(await page.evaluate(rasterFrame, frame)).toBe(png);
          const pixels = await page.evaluate(async (data) => {
            const image = new Image();
            image.src = "data:image/png;base64," + data;
            await image.decode();
            const c = document.createElement("canvas");
            c.width = image.width;
            c.height = image.height;
            const ctx = c.getContext("2d")!;
            ctx.drawImage(image, 0, 0);
            return [
              c.width,
              c.height,
              ...[299, 300, 339, 340].map((x) => Array.from(ctx.getImageData(x, 180, 1, 1).data)),
            ];
          }, png);
          expect(pixels).toEqual([
            640,
            360,
            [0, 0, 0, 0],
            [255, 68, 0, 255],
            [255, 68, 0, 255],
            [0, 0, 0, 0],
          ]);
        }
      }
      expect((await readdir(dir)).sort()).toEqual(
        Array.from({ length: 60 }, (_, i) => frameName(i)),
      );
    } finally {
      await browser.close();
      await rm(dir, { recursive: true, force: true });
    }
  },
  30000,
);
