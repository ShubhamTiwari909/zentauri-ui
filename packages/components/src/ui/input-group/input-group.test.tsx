import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from "./index";

it("keeps an inline action in the keyboard order without submitting the form", async () => {
  const user = userEvent.setup();
  const onAction = vi.fn();
  const onSubmit = vi.fn((event) => event.preventDefault());
  render(
    <form onSubmit={onSubmit}>
      <label htmlFor="endpoint">Endpoint</label>
      <InputGroup appearance="gradient-purple">
        <InputGroupInput id="endpoint" name="endpoint" />
        <InputGroupAddon align="inline-start" aria-hidden>
          GET
        </InputGroupAddon>
        <InputGroupButton onClick={onAction}>Copy</InputGroupButton>
      </InputGroup>
    </form>,
  );
  await user.tab();
  expect(screen.getByRole("textbox", { name: "Endpoint" })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("button", { name: "Copy" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(onAction).toHaveBeenCalledOnce();
  expect(onSubmit).not.toHaveBeenCalled();
});

it("propagates disabled to native inputs, textareas, and actions", () => {
  render(
    <InputGroup disabled>
      <InputGroupInput aria-label="Name" />
      <InputGroupTextarea aria-label="Description" />
      <InputGroupButton>Copy</InputGroupButton>
    </InputGroup>,
  );
  expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
  expect(screen.getByRole("textbox", { name: "Description" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Copy" })).toBeDisabled();
});
