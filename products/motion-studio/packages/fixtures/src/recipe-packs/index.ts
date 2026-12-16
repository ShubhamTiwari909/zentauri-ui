import { expandRecipe, type Project, type Recipe, type RecipeInfo } from "@motion-studio/core";
import { RECIPES } from "../catalog";
import { example } from "./example";
export { example as recipeExample };
export const deferred = ["masks", "magnetic interactions", "depth", "particles"];
const original: Record<string, string> = {
  "studio/card-reveal": "Entrances",
  "studio/hover-lift": "Buttons",
  "studio/word-reveal": "Typography",
};
export function metadata(r: Recipe) {
  const family = original[r.id] ?? r.category;
  const properties = r.tracks.map((t) => t.property);
  return {
    indexVersion: 1,
    key: r.id + "@" + r.version,
    family,
    tags: [
      ...new Set([
        family,
        r.trigger,
        ...r.tags,
        ...r.slots[0].kinds,
        ...properties,
        ...(r.id === "studio/card-reveal" ? ["calm", "dashboard", "entrance"] : []),
      ]),
    ],
    prompt: "Apply " + r.name + " to my " + r.slots[0].kinds[0] + " selection. " + r.description,
    performance: properties.includes("blur")
      ? "Limit blur on large layers."
      : r.split
        ? "Long text creates many pieces."
        : properties.includes("draw")
          ? "Use a stroked path with few nodes."
          : "",
    reducedPose: r.trigger === "load" || r.trigger === "scroll" ? "end" : "start",
    limits: {
      durationMs: [Math.max(...r.tracks.map((t) => t.keys.length - 1), 1), 60000],
      ...(r.parameters.eachMs && { eachMs: [1, 5000] }),
      ...(r.parameters.distancePx !== undefined && { distancePx: [0, 2000] }),
    },
  };
}
export const recipeIndex = new Map(
  RECIPES.map((r) => {
    const info = metadata(r);
    return [info.key, info];
  }),
);
/** Compute support once from real expanded examples, without coupling fixtures to exporters. */
export function recipeInspector<T>(
  targets: T[],
  analyze: (p: Project, t: T) => { targetId: string; decision: string },
) {
  const cache = new WeakMap<Recipe, RecipeInfo>();
  return (recipe: Recipe) => {
    const prior = cache.get(recipe);
    if (prior) return prior;
    const meta = metadata(recipe);
    const info: RecipeInfo = { ...meta, supportedOutputs: [], reviewOutputs: [] };
    if (RECIPES.includes(recipe)) {
      const { project, bindings } = example(recipe);
      const result = expandRecipe(project, recipe, { bindings });
      if (!result.ok) throw Error(recipe.id + " has invalid example");
      for (const target of targets) {
        const { targetId, decision } = analyze(result.project, target);
        if (decision !== "block") info.supportedOutputs.push(targetId);
        if (decision === "review") info.reviewOutputs.push(targetId);
      }
    }
    cache.set(recipe, info);
    return info;
  };
}
