import { it, expect } from "vitest";
import { RECIPES } from "../catalog";
import { recipeIndex, metadata } from "./index";
import { searchRecipes, expandRecipe, timelineDuration, canonicalJson } from "@motion-studio/core";
import { starters } from "./definitions";
import { example } from "./example";
it.each(starters)("resolves $name", async (recipe) => {
  const { project, bindings } = example(recipe);
  const result = expandRecipe(project, recipe, { bindings });
  if (!result.ok) throw Error(JSON.stringify(result.issues));
  const timeline = result.project.timelines[0]!;
  await expect(
    canonicalJson({ timeline, endMs: timelineDuration(timeline, result.project) }) + "\n",
  ).toMatchFileSnapshot("./resolved/" + recipe.preview + ".txt");
});

it("pins ten families of distinct motions and generates the coverage ledger", async () => {
  expect(recipeIndex.size).toBe(50);
  const groups = new Map<string, number>();
  const signatures = new Set<string>();
  const rows = [
    "Family | Recipe | Version | Trigger | Properties | Example end | Reduced pose",
    "--- | --- | --- | --- | --- | --- | ---",
  ];
  for (const r of RECIPES) {
    const { family, reducedPose } = metadata(r);
    groups.set(family, (groups.get(family) ?? 0) + 1);
    signatures.add(
      canonicalJson([
        r.trigger,
        r.split ?? null,
        r.tracks.map((t) => [t.property, t.keys.map((k) => k.distance ?? k.value)]),
      ]),
    );
    const { project, bindings } = example(r);
    const result = expandRecipe(project, r, { bindings });
    if (!result.ok) throw Error(r.name + JSON.stringify(result.issues));
    rows.push(
      [
        family,
        r.id,
        r.version,
        r.trigger,
        r.tracks.map((t) => t.property).join(", "),
        timelineDuration(result.project.timelines[0]!, result.project) + " ms",
        reducedPose,
      ].join(" | "),
    );
  }
  expect(signatures.size).toBe(50);
  expect([...groups.values()]).toEqual(Array(10).fill(5));
  await expect(
    "# Recipe coverage v1\n\n" + rows.slice(0, 2).concat(rows.slice(2).sort()).join("\n") + "\n",
  ).toMatchFileSnapshot("../../../../docs/recipe-coverage.md");
});
it.each(RECIPES)("expands $id at both limits without changing the fixture", (r) => {
  const { project, bindings } = example(r);
  for (const high of [true, false]) {
    const params = Object.fromEntries(
      Object.entries(metadata(r).limits).map(([key, pair]) => [key, pair[high ? 1 : 0]]),
    );
    const result = expandRecipe(project, r, { bindings, params });
    if (!result.ok) throw Error(JSON.stringify(result.issues));
    expect(project.timelines).toEqual([]);
  }
});
it("matches ordered bindings, counts line breaks and pages deterministically", () => {
  const inspect = (r: (typeof RECIPES)[number]) => ({
    ...metadata(r),
    supportedOutputs: ["web"],
    reviewOutputs: [],
  });
  const query = {
    intent: "calm dashboard entrance",
    kinds: ["rect", "rect", "rect"] as "rect"[],
    durationBudgetMs: 900,
    ids: ["c", "a", "b"],
    targetId: "web",
    limit: 1,
  };
  const first = searchRecipes(RECIPES, inspect, query);
  expect(first.items[0]).toMatchObject({
    id: "studio/card-reveal",
    durationMs: 760,
    bindings: { card: query.ids },
  });
  expect(searchRecipes([...RECIPES].reverse(), inspect, { ...query, offset: 1 }).items[0]?.id).toBe(
    "studio/blur-rise",
  );
  expect(
    searchRecipes(RECIPES, inspect, { intent: "Line cascade", text: "a\nb\nc" }).items[0]
      ?.durationMs,
  ).toBe(720);
  expect(searchRecipes(RECIPES, inspect, { intent: "unknown" }).alternatives).toHaveLength(3);
});
