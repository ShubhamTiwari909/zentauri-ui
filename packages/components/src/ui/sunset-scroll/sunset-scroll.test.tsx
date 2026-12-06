import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SunsetScroll } from "./index";

describe("SunsetScroll", () => {
  it("composes day and night artwork with a dynamic foreground", () => {
    const scene = (progress: number) => (
      <SunsetScroll
        progress={progress}
        day={<span>Day art</span>}
        night={<span>Night art</span>}
      >
        {(value) => (value >= 0.5 ? "Nightfall" : "Afterglow")}
      </SunsetScroll>
    );
    const { rerender } = render(scene(0));
    expect(screen.getByText("Afterglow")).toBeInTheDocument();
    rerender(scene(0.8));
    expect(screen.getByText("Nightfall")).toBeInTheDocument();
    expect(screen.getByText("Night art").parentElement).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.getByText("Nightfall").parentElement).toHaveStyle(
      "--motion-progress: 0.8",
    );
  });
});
