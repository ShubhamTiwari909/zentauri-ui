import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { VisualPresetPicker } from "./index";

it("uses native radio selection, skips disabled choices, and submits the active preset", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const { container } = render(
    <form>
      <VisualPresetPicker
        name="palette"
        label="Palette"
        onValueChange={onValueChange}
        options={[
          {
            value: "coast",
            label: "Coast",
            thumbnail: <span>Decorative color</span>,
          },
          { value: "amber", label: "Amber", thumbnail: null, disabled: true },
          { value: "pine", label: "Pine", thumbnail: null },
        ]}
      />
    </form>,
  );
  expect(screen.getByRole("radio", { name: "Coast" })).toBeChecked();
  await user.tab();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("radio", { name: "Pine" })).toBeChecked();
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("pine");
  expect(new FormData(container.querySelector("form")!).get("palette")).toBe(
    "pine",
  );
});
