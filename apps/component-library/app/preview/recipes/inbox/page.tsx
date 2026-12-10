import type { Metadata } from "next";
import Demo from "@zentauri-ui/zentauri-components/recipes/inbox";
import recipes from "@zentauri-ui/zentauri-components/recipes.json";
import { ProductRecipePreview } from "@/components/preview/product-patterns/recipe-preview";

const recipe = recipes["inbox"];
export const metadata: Metadata = {
  title: "Inbox Recipe · Zentauri UI",
  description: recipe.description,
  alternates: { canonical: recipe.docsPath },
};

export default function RecipePage() {
  return (
    <ProductRecipePreview
      title="Inbox"
      description={recipe.description}
      code={recipe.code}
    >
      <Demo />
    </ProductRecipePreview>
  );
}
