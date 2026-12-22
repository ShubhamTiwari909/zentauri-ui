import AccountRecovery from "@zentauri-ui/zentauri-components/recipes/account-recovery";
import { RecipePreview, recipeMetadata } from "../recipe-preview";

export const metadata = recipeMetadata("account-recovery", "Account Recovery");

export default function AccountRecoveryPage() {
  return (
    <RecipePreview
      slug="account-recovery"
      title="Account Recovery"
      hint={
        "Request a sample link with alex@example.com. Try the expired link or open the demo link. This example has no authentication backend."
      }
    >
      <AccountRecovery />
    </RecipePreview>
  );
}
