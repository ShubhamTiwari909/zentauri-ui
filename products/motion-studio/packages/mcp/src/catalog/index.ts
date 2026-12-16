import {
  expandRecipe,
  RecipeInputSchema,
  RecipeSchema,
  recipeIssue,
  type OperationHandler,
} from "@motion-studio/core";
import {
  recipeIndex,
  PRESET_INFO,
  RECIPES,
  STUDIO_TOKENS,
  recipeSummary,
  searchCatalog,
  type CatalogItem,
} from "@motion-studio/fixtures";
import { z } from "zod";
import { inspectRecipe } from "../recipe-search";
import { listSamples } from "../samples";

export const catalog: CatalogItem[] = [
  ...listSamples().map((item) => ({
    id: item.id,
    kind: item.kind,
    name: item.name,
    description: item.about ?? item.name,
    tags: [...item.triggers, ...item.properties, ...item.elementTypes, ...item.stagger],
  })),
  ...PRESET_INFO.map((p) => ({ ...p, kind: "preset" as const, tags: [p.category] })),
  ...RECIPES.map(recipeSummary),
];
export function discover(query: string, kind?: CatalogItem["kind"]) {
  const items = searchCatalog(
    catalog.filter((item) => !kind || item.kind === kind),
    query,
  );
  return items.length
    ? { items }
    : { items, suggestion: "Try reveal, hover or text. Pointer following is unsupported." };
}
export function detail(id: string) {
  const recipe = RECIPES.find((r) => r.id === id);
  if (recipe)
    return {
      recipe,
      metadata: { ...recipeIndex.get(recipe.id + "@" + recipe.version), ...inspectRecipe(recipe) },
      pack: STUDIO_TOKENS,
      operation: {
        op: "applyRecipe",
        recipeId: id,
        version: recipe.version,
        bindings: { [recipe.slots[0].name]: ["layer-id"] },
      },
    };
  return (
    catalog.find((item) => item.id === id) ?? {
      suggestion: "Search list_samples with query or kind first.",
    }
  );
}
export const recipeOperation = RecipeInputSchema.extend({
  op: z.literal("applyRecipe"),
  recipeId: z.string().max(100),
  version: z.string().max(32),
  definition: RecipeSchema.optional(),
});
const apply: OperationHandler = (draft, raw, changes) => {
  const parsed = recipeOperation.safeParse(raw);
  if (!parsed.success) return recipeIssue(parsed.error.message, "applyRecipe");
  const { recipeId, version, definition, op: _, ...input } = parsed.data;
  const recipe = definition ?? RECIPES.find((r) => r.id === recipeId);
  if (
    !recipe ||
    recipe.id !== recipeId ||
    recipe.version !== version ||
    (definition && recipeId.startsWith("studio/"))
  )
    return recipeIssue(
      "Choose a published recipe version or supply a matching personal definition.",
      "recipeId",
    );
  const result = expandRecipe(draft, recipe, { ...input, pack: input.pack ?? STUDIO_TOKENS });
  if (!result.ok) return result.issues[0];
  draft.timelines = result.project.timelines;
  changes.push(...result.changes);
};
export const recipeHandlers = new Map([["applyRecipe", apply]]);
