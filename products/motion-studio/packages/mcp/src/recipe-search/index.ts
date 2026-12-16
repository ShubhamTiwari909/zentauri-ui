import { searchRecipes } from "@motion-studio/core";
import { EXPORT_TARGETS, analyzeExport } from "@motion-studio/exporters";
import { RECIPES, recipeInspector } from "@motion-studio/fixtures";
import { z } from "zod";
export const inspectRecipe = recipeInspector(EXPORT_TARGETS, analyzeExport);
export const recipeFilters = {
  intent: z.string().max(200).optional(),
  kinds: z
    .array(z.enum(["rect", "text", "ellipse", "group", "image", "path"]))
    .min(1)
    .max(64)
    .optional(),
  ids: z
    .array(z.string().regex(/^[a-z][a-z0-9-]{0,63}$/))
    .min(1)
    .max(64)
    .optional(),
  text: z.string().max(10000).optional(),
  durationBudgetMs: z.number().int().positive().max(3600000).optional(),
  family: z.string().max(100).optional(),
  trigger: z.enum(["load", "hover", "click", "scroll"]).optional(),
  reduced: z.boolean().optional(),
  targetId: z.string().max(100).optional(),
  limit: z.number().int().min(1).max(20).optional(),
  offset: z.number().int().nonnegative().optional(),
};
type Filters = z.infer<z.ZodObject<typeof recipeFilters>>;
export function findRecipes(query: Filters) {
  const page = searchRecipes(RECIPES, inspectRecipe, query);
  // Share identical output lists once per page.
  const outputs: string[][] = [];
  const items = page.items.map(({ supportedOutputs, ...item }) => {
    const index = outputs.indexOf(supportedOutputs);
    const group =
      index >= 0 ? index : outputs.findIndex((group) => group.join() === supportedOutputs.join());
    return { ...item, outputGroup: group < 0 ? outputs.push(supportedOutputs) - 1 : group };
  });
  return { ...page, items, supportedOutputs: outputs };
}
