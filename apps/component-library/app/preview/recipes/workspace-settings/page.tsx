import WorkspaceSettings from "@zentauri-ui/zentauri-components/recipes/workspace-settings";
import { RecipePreview, recipeMetadata } from "../recipe-preview";

export const metadata = recipeMetadata(
  "workspace-settings",
  "Workspace Settings",
);

export default function WorkspaceSettingsPage() {
  return (
    <RecipePreview
      slug="workspace-settings"
      title="Workspace Settings"
      hint={
        "Edit as Owner and refresh after saving. Switch to Viewer to try read-only mode. Roles are simulated and preferences stay in this browser. Enforce permissions on your server in a real app."
      }
    >
      <WorkspaceSettings />
    </RecipePreview>
  );
}
