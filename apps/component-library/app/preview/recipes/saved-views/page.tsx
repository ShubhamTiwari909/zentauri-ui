import type { Metadata } from "next";
import Demo from "@zentauri-ui/zentauri-components/recipes/saved-views";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";
import { ProductRecipePreview } from "@/components/preview/product-patterns/recipe-preview";

const recipe = recipes["saved-views"];
export const metadata: Metadata = {
  title: "Saved Views Recipe · Zentauri UI",
  description: recipe.description,
  alternates: {
    canonical: recipe.docsPath,
    types: { "text/markdown": `${recipe.docsPath}.md` },
  },
};

export default function RecipePage() {
  return (
    <ProductRecipePreview title="Saved Views" recipe={recipe}>
      <Demo preserveHistoryState={false} />
    </ProductRecipePreview>
  );
}
