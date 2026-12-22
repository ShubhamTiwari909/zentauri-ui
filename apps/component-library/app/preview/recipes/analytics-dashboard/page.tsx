import AnalyticsDashboard from "@zentauri-ui/zentauri-components/recipes/analytics-dashboard";
import { RecipePreview, recipeMetadata } from "../recipe-preview";

export const metadata = recipeMetadata(
  "analytics-dashboard",
  "Analytics Dashboard",
);

export default function AnalyticsDashboardPage() {
  return (
    <RecipePreview
      slug="analytics-dashboard"
      title="Analytics Dashboard"
      hint={
        "Sample orders run from November 1 to 10. Compare the first week with the full month, or choose November 11–15 to see the empty state."
      }
    >
      <AnalyticsDashboard />
    </RecipePreview>
  );
}
