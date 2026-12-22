import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import Login from "../../../packages/components/cli/recipes/login-otp";
it("rejects superseded codes, resets digits and returns to a blank login on sign out", () => {
  render(<Login />);
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "alex@example.com" },
  });
  click("Send code");
  click("Change email");
  expect(screen.getByLabelText("Email address")).toHaveValue(
    "alex@example.com",
  );
  click("Send code");
  const paste = (value: string) =>
    fireEvent.paste(screen.getByLabelText("Digit 1 of 6"), {
      clipboardData: { getData: () => value },
    });
  click("Verify code");
  expect(screen.getByText("Enter all six digits.")).toBeVisible();
  click("Resend code");
  paste("381426");
  click("Verify code");
  expect(screen.getByText(/Incorrect code/)).toBeVisible();
  expect(screen.getByLabelText("Digit 1 of 6")).toHaveFocus();
  paste("381427");
  click("Verify code");
  click("Sign out");
  expect(screen.getByLabelText("Email address")).toHaveValue("");
});
