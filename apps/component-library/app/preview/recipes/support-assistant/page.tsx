import SupportAssistant from "@zentauri-ui/zentauri-components/recipes/support-assistant";
import { RecipePreview, recipeMetadata } from "../recipe-preview";

export const metadata = recipeMetadata(
  "support-assistant",
  "Support Assistant",
);

export default function SupportAssistantPage() {
  return (
    <RecipePreview
      slug="support-assistant"
      title="Support Assistant"
      hint={
        "Ask about uploads or filters. Stop a reply and retry it, or switch to plain text while it streams. The demo uses local answers and needs no API key."
      }
    >
      <SupportAssistant />
    </RecipePreview>
  );
}
