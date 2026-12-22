import LoginandOTP from "@zentauri-ui/zentauri-components/recipes/login-otp";
import { RecipePreview, recipeMetadata } from "../recipe-preview";

export const metadata = recipeMetadata("login-otp", "Login and OTP");

export default function LoginandOTPPage() {
  return (
    <RecipePreview
      slug="login-otp"
      title="Login and OTP"
      hint={
        "Enter a sample email and paste the displayed code. Resending replaces it. In production, issue and verify codes and establish sessions on your server."
      }
    >
      <LoginandOTP />
    </RecipePreview>
  );
}
