import { expect, test } from "@playwright/test";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { SNAPSHOTS } from "../support/exports";
import { pairwiseTargets, selectTargets } from "../support/matrix";

/** The pairwise matrix (ADR 0020) is only worth running if it really covers every pair. */
test.describe("Export target matrix", () => {
  const targets = readdirSync(join(SNAPSHOTS, "hero-entrance"));

  test("the full matrix is every target", () => {
    expect(selectTargets(targets, "full")).toEqual(targets);
  });

  test("the pairwise matrix puts every pair of choices together, with far fewer targets", () => {
    const picked = pairwiseTargets(targets);
    const parts = (target: string) => target.split("-");
    for (let i = 0; i < 4; i++)
      for (let j = i + 1; j < 4; j++)
        for (const target of targets) {
          const [a, b] = [parts(target)[i], parts(target)[j]];
          expect(
            picked.some((p) => parts(p)[i] === a && parts(p)[j] === b),
            `${a} with ${b}`,
          ).toBe(true);
        }
    expect(picked.length).toBeLessThanOrEqual(targets.length / 3);
    expect(pairwiseTargets(targets)).toEqual(picked);
  });
});
