import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { TimelineScrubber } from ".";

it("previews chapters and commits pointer seeks only after release", () => {
  const onSeek = vi.fn();
  render(
    <TimelineScrubber
      appearance="emerald"
      duration={120}
      value={60}
      label="Seek recording"
      chapters={[{ time: 48, label: "Review" }]}
      onSeek={onSeek}
    />,
  );
  expect(document.querySelector('[data-slot="timeline-scrubber"]')).toHaveClass(
    "[--_zui-appearance-accent:var(--zui-color-emerald,#047857)]",
  );
  const control = screen.getByRole("slider", { name: "Seek recording" });
  expect(control).toHaveAttribute("aria-valuetext", "1:00");
  fireEvent.focus(control);
  expect(screen.getByText("1:00 · Review")).toBeInTheDocument();
  fireEvent.change(control, { target: { value: "65" } });
  expect(onSeek).toHaveBeenCalledWith(65);
  onSeek.mockClear();

  vi.spyOn(control, "getBoundingClientRect").mockReturnValue(
    DOMRect.fromRect({ width: 100 }),
  );
  const pointerEvent = (type: string, clientX: number) =>
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      pointerId: 1,
      isPrimary: true,
      button: 0,
      pointerType: "mouse",
      clientX,
    });

  fireEvent(control, pointerEvent("pointerdown", 50));
  fireEvent(control, pointerEvent("pointermove", 75));
  expect(onSeek).not.toHaveBeenCalled();
  fireEvent(control, pointerEvent("pointerup", 75));
  expect(onSeek).toHaveBeenCalledExactlyOnceWith(90);
});
