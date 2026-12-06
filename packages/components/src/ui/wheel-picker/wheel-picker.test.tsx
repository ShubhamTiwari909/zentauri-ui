import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WheelPicker } from "./index";

const options = [
  { value: "15", label: "15 minutes" },
  { value: "30", label: "30 minutes", disabled: true },
  { value: "45", label: "45 minutes" },
  { value: "60", label: "60 minutes" },
];

afterEach(() => vi.useRealTimers());

it("selects enabled options with the keyboard and includes the value in a form", () => {
  const { container } = render(
    <form>
      <WheelPicker label="Duration" options={options} name="duration" />
    </form>,
  );
  const list = screen.getByRole("listbox", { name: "Duration" });
  fireEvent.keyDown(list, { key: "ArrowDown" });
  const chosen = screen.getByRole("option", {
    name: "45 minutes",
    selected: true,
  });
  expect(list).toHaveAttribute("aria-activedescendant", chosen.id);
  expect(new FormData(container.querySelector("form")!).get("duration")).toBe(
    "45",
  );
});

it("selects the nearest enabled option after scrolling", () => {
  vi.useFakeTimers();
  const change = vi.fn();
  render(
    <WheelPicker label="Duration" options={options} onValueChange={change} />,
  );
  const list = screen.getByRole("listbox");
  list.scrollTop = 93;
  fireEvent.scroll(list);
  act(() => vi.advanceTimersByTime(150));
  expect(
    screen.getByRole("option", { name: "45 minutes", selected: true }),
  ).toBeVisible();
  expect(change).toHaveBeenCalledExactlyOnceWith("45");
});

it("keeps the viewport on the controlled selection when a change is declined", () => {
  vi.useFakeTimers();
  const onValueChange = vi.fn();
  render(
    <WheelPicker
      label="Duration"
      options={options}
      value="15"
      onValueChange={onValueChange}
    />,
  );
  const list = screen.getByRole("listbox");
  list.scrollTop = 90;
  fireEvent.scroll(list);
  act(() => vi.advanceTimersByTime(150));
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("45");
  expect(list.scrollTop).toBe(0);
  expect(screen.getByRole("option", { selected: true })).toHaveTextContent(
    "15 minutes",
  );
});

it("cancels pending scroll selection when options change and omits disabled values from forms", () => {
  vi.useFakeTimers();
  const onValueChange = vi.fn();
  const picker = (currentOptions: typeof options, disabled = false) => (
    <form aria-label="Settings">
      <WheelPicker
        label="Duration"
        name="duration"
        options={currentOptions}
        disabled={disabled}
        onValueChange={onValueChange}
      />
    </form>
  );
  const { rerender } = render(picker(options));
  const list = screen.getByRole("listbox");
  list.scrollTop = 88;
  fireEvent.scroll(list);
  expect(vi.getTimerCount()).toBe(1);
  rerender(picker(options.slice(0, 2)));
  expect(vi.getTimerCount()).toBe(0);
  act(() => vi.advanceTimersByTime(150));
  expect(onValueChange).not.toHaveBeenCalled();
  expect(list.scrollTop).toBe(0);

  rerender(picker(options, true));
  fireEvent.keyDown(list, { key: "End" });
  expect(onValueChange).not.toHaveBeenCalled();
  expect(list).toHaveAttribute("aria-disabled", "true");
  expect(
    new FormData(screen.getByRole<HTMLFormElement>("form")).has("duration"),
  ).toBe(false);
});

it("preserves a pending scroll through equivalent options passed on rerender", () => {
  vi.useFakeTimers();
  const onValueChange = vi.fn();
  const picker = () => (
    <WheelPicker
      label="Duration"
      options={options.map((option) => ({ ...option }))}
      onValueChange={onValueChange}
    />
  );
  const { rerender } = render(picker());
  const list = screen.getByRole("listbox");
  list.scrollTop = 90;
  fireEvent.scroll(list);
  rerender(picker());
  expect(list.scrollTop).toBe(90);
  act(() => vi.advanceTimersByTime(150));
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("45");
});
