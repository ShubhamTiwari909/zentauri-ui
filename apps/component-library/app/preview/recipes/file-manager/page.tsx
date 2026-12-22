import type { Metadata } from "next";
import Demo from "@zentauri-ui/zentauri-components/recipes/file-manager";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";
import { ProductRecipePreview } from "@/components/preview/product-patterns/recipe-preview";

const recipe = recipes["file-manager"];
export const metadata: Metadata = {
  title: "File Manager Recipe · Zentauri UI",
  description: recipe.description,
  alternates: {
    canonical: recipe.docsPath,
    types: { "text/markdown": `${recipe.docsPath}.md` },
  },
};

export default function RecipePage() {
  return (
    <ProductRecipePreview title="File Manager" recipe={recipe}>
      <Demo />
    </ProductRecipePreview>
  );
}
