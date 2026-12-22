import APIExplorer from "@zentauri-ui/zentauri-components/recipes/api-explorer";
import { RecipePreview, recipeMetadata } from "../recipe-preview";

export const metadata = recipeMetadata("api-explorer", "API Explorer");

export default function APIExplorerPage() {
  return (
    <RecipePreview
      slug="api-explorer"
      title="API Explorer"
      hint={
        "Choose a request and run the sample. Open Explore JSON to inspect nested values, or try Missing job for a 404 response."
      }
    >
      <APIExplorer />
    </RecipePreview>
  );
}
