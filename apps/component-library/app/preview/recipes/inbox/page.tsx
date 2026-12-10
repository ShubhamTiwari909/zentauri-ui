import type { Metadata } from "next";
import Demo from "@zentauri-ui/zentauri-components/recipes/inbox";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";
import { ProductRecipePreview } from "@/components/preview/product-patterns/recipe-preview";

const recipe = recipes["inbox"];
export const metadata: Metadata = {
  title: "Inbox Recipe · Zentauri UI",
  description: recipe.description,
  alternates: {
    canonical: recipe.docsPath,
    types: { "text/markdown": `${recipe.docsPath}.md` },
  },
};

export default function RecipePage() {
  return (
    <ProductRecipePreview title="Inbox" recipe={recipe}>
      <Demo />
    </ProductRecipePreview>
  );
}
