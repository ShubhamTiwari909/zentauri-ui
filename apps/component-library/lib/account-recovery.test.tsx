import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import Recovery from "../../../packages/components/cli/recipes/account-recovery";
it("recovers from expiry and focuses each invalid field before clearing the form", () => {
  render(<Recovery />);
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fill("Account email", "alex@example.com");
  click("Request reset link");
  expect(screen.getByRole("status")).toHaveTextContent(
    "If this address has an account",
  );
  click("Try expired link");
  expect(screen.getByRole("alert")).toBeVisible();
  click("Request another link");
  click("Open demo link");
  const submit = () => click("Reset demo password");
  submit();
  expect(screen.getByLabelText("New demo password")).toHaveFocus();
  fill("New demo password", "sample details only");
  submit();
  expect(screen.getByLabelText("Confirm demo password")).toHaveFocus();
  expect(screen.getByText(/do not match/)).toBeVisible();
  fill("Confirm demo password", "sample details only");
  submit();
  expect(screen.queryByLabelText("New demo password")).toBeNull();
  click("Start over");
  expect(screen.getByLabelText("Account email")).toHaveValue("");
});
