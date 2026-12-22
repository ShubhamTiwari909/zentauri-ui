import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ValidationSummary } from "./index";
const errors = [
  { fieldId: "profile:email", message: "Enter an email" },
  { message: "Unable to save" },
];

it("hides empty lists and leaves focus alone by default", () => {
  const { rerender } = render(
    <>
      <input />
      <ValidationSummary errors={[]} />
    </>,
  );
  expect(screen.queryByRole("region")).toBeNull();
  screen.getByRole("textbox").focus();
  rerender(
    <>
      <input />
      <ValidationSummary errors={errors} />
    </>,
  );
  expect(screen.getByRole("textbox")).toHaveFocus();
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.getByText("Unable to save")).toBeVisible();
});
it("focuses on failed submissions without stealing focus as errors change", () => {
  const ref = createRef<HTMLDivElement>();
  const form = (attempt: number, items = errors) => (
    <>
      <ValidationSummary
        errors={items}
        heading="Review profile"
        ref={ref}
        focusKey={attempt}
      />
      <input id="profile:email" />
    </>
  );
  const { rerender } = render(form(1));
  expect(screen.getByRole("region", { name: "Review profile" })).toHaveFocus();
  fireEvent.click(screen.getByRole("link", { name: "Enter an email" }));
  expect(screen.getByRole("textbox")).toHaveFocus();
  rerender(form(1, errors.slice(0, 1)));
  expect(screen.getByRole("textbox")).toHaveFocus();
  rerender(form(2));
  expect(ref.current).toHaveFocus();
  rerender(form(2, []));
  expect(ref.current).toBeNull();
});
