import type { Metadata } from "next";
import Demo from "@zentauri-ui/zentauri-components/recipes/gallery-lightbox";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";
import { ProductRecipePreview } from "@/components/preview/product-patterns/recipe-preview";

const recipe = recipes["gallery-lightbox"];
export const metadata: Metadata = {
  title: "Gallery Lightbox Recipe · Zentauri UI",
  description: recipe.description,
  alternates: { canonical: recipe.docsPath },
};

export default function RecipePage() {
  return (
    <ProductRecipePreview
      title="Gallery Lightbox"
      description={recipe.description}
      code={recipe.code}
    >
      <Demo />
    </ProductRecipePreview>
  );
}
