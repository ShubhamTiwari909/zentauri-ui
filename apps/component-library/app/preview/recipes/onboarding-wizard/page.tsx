import OnboardingWizard from "@zentauri-ui/zentauri-components/recipes/onboarding-wizard";
import { RecipePreview, recipeMetadata } from "../recipe-preview";

export const metadata = recipeMetadata(
  "onboarding-wizard",
  "Onboarding Wizard",
);

export default function OnboardingWizardPage() {
  return (
    <RecipePreview
      slug="onboarding-wizard"
      title="Onboarding Wizard"
      hint={
        "Go back to edit either entry without losing your work. Finish setup to complete the local demo, then start over to clear it."
      }
    >
      <OnboardingWizard />
    </RecipePreview>
  );
}
