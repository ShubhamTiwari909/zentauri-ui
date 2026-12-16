import { it, expect } from "vitest";
import {
  expandRecipe,
  extractRecipe,
  ProjectSchema,
  RecipeSchema,
  TokenPackSchema,
  timelineDuration,
  splitText,
  expandStagger,
} from "@motion-studio/core";
import { RECIPES, STUDIO_TOKENS, recipeSummary, searchCatalog } from "./index";
const card = RECIPES[0]!,
  hover = RECIPES[1]!,
  word = RECIPES[2]!;
const ids = ["one", "two", "three"];
const project = ProjectSchema.parse({
  schemaVersion: 10,
  project: { name: "Cards", width: 600, height: 400 },
  timelines: [],
  elements: ids.map((id, index) => ({
    id,
    type: "rect",
    name: id,
    style: {
      opacity: 0.6 + index / 10,
      backgroundColor: ["#2046d9", "#098d73", "#d44535"][index]!,
      borderRadius: 16,
    },
    frame: { x: 80 + index * 160, y: 130 + index * 20, width: 120, height: 100 },
  })),
});
const bindings = { card: ids };

it("publishes a reproducible catalog and a resolved reveal fixture for integration", async () => {
  await expect(
    JSON.stringify({ recipes: RECIPES, pack: STUDIO_TOKENS }, null, 2) + "\n",
  ).toMatchFileSnapshot("../../../../docs/recipes.json");
  const result = expandRecipe(project, card, { bindings });
  if (!result.ok) throw Error(JSON.stringify(result.issues));
  await expect(JSON.stringify(result.project, null, 2) + "\n").toMatchFileSnapshot(
    "./card-reveal/resolved.json",
  );
  const timeline = result.project.timelines[0]!;
  expect(timelineDuration(timeline)).toBe(760);
  expect(timeline.tracks.filter((k) => k.property === "y").map((k) => k.keyframes[0]!.t)).toEqual([
    0, 80, 160,
  ]);
  expect(timeline.tracks.map((k) => k.keyframes.at(-1)!.v)).toEqual([0, 0.6, 0, 0.7, 0, 0.8]);
  expect(result.project.elements).toEqual(project.elements);
  expect(project.timelines).toEqual([]);
  const original = JSON.stringify(result.project);
  const repeat = expandRecipe(result.project, card, { bindings });
  if (repeat.ok) throw Error("unreviewed replacement");
  expect(repeat.issues).toHaveLength(6);
  expect(JSON.stringify(result.project)).toBe(original);
  const conflicts = Object.fromEntries(
    repeat.issues.map((i, n) => [i.path, n === 0 ? ("replace" as const) : ("skip" as const)]),
  );
  const replaced = expandRecipe(result.project, card, { bindings, conflicts });
  if (!replaced.ok) throw Error(JSON.stringify(replaced.issues));
  expect(replaced.project.timelines.map((t) => t.tracks.length)).toEqual([5, 1]);
  expect(replaced.timelineId).toBe("studio-card-reveal-2");
});

it("keeps bindings ordered, freezes token values and captures independent offsets", () => {
  const pack = TokenPackSchema.parse(STUDIO_TOKENS);
  const result = expandRecipe(project, card, {
    bindings: { card: ["three", "two"] },
    params: { durationMs: { token: "fast" } },
    pack,
  });
  if (!result.ok) throw Error("failed");
  pack.tokens.fast!.value = 400;
  expect(result.project.timelines[0]!.tracks[0]!.target).toBe("three");
  expect(timelineDuration(result.project.timelines[0]!)).toBe(320);
  const captured = extractRecipe(result.project, "two", "Two", "layer");
  expect(captured.tracks[0]!.keys[0]!.t).toBe(0);
  const reapplied = expandRecipe(project, captured, { bindings: { layer: ["one"] } });
  if (!reapplied.ok) throw Error("invalid capture");
  expect(reapplied.project.timelines[0]!.tracks[1]!.keyframes.at(-1)!.v).toBe(0.6);
});
it("rejects unsupported bindings, parameters and untrusted recipe data", () => {
  for (const input of [
    { bindings: { card: ["one", "one"] } },
    { bindings: { missing: ids } },
    { bindings, params: { durationMs: 0.5 } },
    { bindings, params: { durationMs: { token: "short" } }, pack: STUDIO_TOKENS },
    { bindings, params: { durationMs: { token: "absent" } } },
    { bindings, params: { speed: 4 } },
  ]) {
    expect(expandRecipe(project, card, input as Parameters<typeof expandRecipe>[2]).ok).toBe(false);
  }
  const locked = ProjectSchema.parse(project);
  locked.elements[0]!.locked = true;
  expect(expandRecipe(locked, card, { bindings }).ok).toBe(false);
  expect(expandRecipe(project, word, { bindings: { headline: ["one"] } }).ok).toBe(false);
  for (const patch of [
    { script: "x()" },
    { formatVersion: 2 },
    { tracks: [...card.tracks, card.tracks[0]] },
    { trigger: "pointer-follow" },
  ])
    expect(RecipeSchema.safeParse({ ...card, ...patch }).success).toBe(false);
  expect(
    TokenPackSchema.safeParse({ ...STUDIO_TOKENS, tokens: { loop: { token: "loop" } } }).success,
  ).toBe(false);
});
it("uses hover and native word splitting with accessible source text", () => {
  const result = expandRecipe(project, hover, { bindings: { item: ["two"] } });
  if (!result.ok) throw Error("hover failed");
  expect(result.project.timelines[0]!.trigger).toEqual({ type: "hover", target: "two" });
  const content = "Hello  👋🏽\nworld";
  const source = ProjectSchema.parse({
    ...project,
    elements: [{ ...project.elements[0], type: "text", content }],
  });
  const words = expandRecipe(source, word, { bindings: { headline: ["one"] } });
  if (!words.ok) throw Error("words failed");
  expect(
    splitText(content, "word")
      .map((run) => run.text)
      .join(""),
  ).toBe(content);
  expect(expandStagger(words.project).timelines[0]!.tracks).toHaveLength(6);
  expect(words.project.elements).toEqual(source.elements);
  expect(() => extractRecipe(words.project, "one", "Words", "text")).toThrow(/split/);
});
it("ranks exact IDs, labels and tags with stable ties", () => {
  const entries = RECIPES.map(recipeSummary);
  expect(searchCatalog(entries, "studio/hover-lift")[0]?.id).toBe(hover.id);
  expect(searchCatalog(entries, "Word reveal")[0]?.id).toBe(word.id);
  expect(searchCatalog(entries.reverse(), "reveal").map((e) => e.id)).toEqual([card.id, word.id]);
  expect(searchCatalog(entries, "pointer-follow")).toEqual([]);
});
