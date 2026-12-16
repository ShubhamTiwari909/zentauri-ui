import { RecipeSchema, TokenPackSchema, type Recipe } from "@motion-studio/core";
import card from "./card-reveal/recipe.json" with { type: "json" };
import hover from "./hover-lift.json" with { type: "json" };
import words from "./word-reveal.json" with { type: "json" };
import presets from "./presets.json" with { type: "json" };

import { starters, additional } from "../recipe-packs/definitions";
export const RECIPES = [
  ...[card, hover, words].map((data) => RecipeSchema.parse(data)),
  ...starters,
  ...additional,
];
export const STUDIO_TOKENS = TokenPackSchema.parse({
  formatVersion: 1,
  id: "studio/default",
  version: "1.0.0",
  tokens: {
    fast: { unit: "ms", value: 240 },
    short: { unit: "px", value: 12 },
    smooth: { unit: "ease", value: "easeInOut" },
  },
});
export const PRESET_INFO = presets;
export type CatalogItem = {
  kind: "sample" | "tour" | "preset" | "recipe";
  id: string;
  name: string;
  description: string;
  tags: string[];
};
export const recipeSummary = (r: Recipe): CatalogItem => ({
  kind: "recipe",
  id: r.id,
  name: r.name,
  description: r.description,
  tags: [r.category, ...r.tags, ...r.slots[0].kinds],
});
export function searchCatalog(items: CatalogItem[], query = "") {
  const q = query.trim().toLowerCase();
  function score(item: CatalogItem) {
    const name = item.name.toLowerCase(),
      tags = item.tags.map((tag) => tag.toLowerCase());
    if (!q || item.id === q) return 0;
    if (name === q) return 1;
    if (tags.includes(q)) return 2;
    if (name.includes(q) || item.id.includes(q)) return 3;
    if (
      q
        .split(/\s+/)
        .every((term) =>
          [item.id, name, ...tags, item.description.toLowerCase()].some((field) =>
            field.includes(term),
          ),
        )
    )
      return 4;
    return 5;
  }
  return items
    .map((item) => ({ item, rank: score(item) }))
    .filter((entry) => entry.rank < 5)
    .sort((a, b) => a.rank - b.rank || (a.item.id < b.item.id ? -1 : a.item.id > b.item.id ? 1 : 0))
    .map((entry) => entry.item);
}
