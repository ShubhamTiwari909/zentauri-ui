import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { zuiActivityHeatmapTintedLevels } from "../../design-system/activity-heatmap";
import { ActivityHeatmap } from ".";

it("fills missing dates across leap day and moves focus with the keyboard", () => {
  const onDaySelect = vi.fn();
  render(
    <ActivityHeatmap
      appearance="emerald"
      data={[
        { date: "2024-02-28", value: 8 },
        { date: "2024-03-01", value: 3 },
      ]}
      formatDay={({ date, value }) => `${date} count ${value}`}
      onDaySelect={onDaySelect}
    />,
  );
  expect(document.querySelector('[data-slot="activity-heatmap"]')).toHaveClass(
    "[--_zui-appearance-accent:var(--zui-color-emerald,#047857)]",
  );
  const first = screen.getByRole("button", { name: "2024-02-28 count 8" });
  expect(first).toHaveClass(zuiActivityHeatmapTintedLevels[4]);
  const leap = screen.getByRole("button", { name: "2024-02-29 count 0" });
  first.focus();
  fireEvent.keyDown(first, { key: "ArrowDown" });
  expect(leap).toHaveFocus();
  fireEvent.click(leap);
  expect(onDaySelect).toHaveBeenCalledWith({ date: "2024-02-29", value: 0 });
});
