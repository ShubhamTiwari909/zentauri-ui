import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PhotoTrail } from "./index";

describe("PhotoTrail", () => {
  it("bounds the number of stamps and removes them after reduced-motion playback", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(
        <PhotoTrail images={["/a.jpg", "/b.jpg"]} maxPhotos={2} />,
      );
      fireEvent.click(screen.getByRole("button", { name: "Show trail" }));
      const photos = container.querySelectorAll("img");
      expect(photos).toHaveLength(2);
      expect(photos[0]).toHaveAttribute("src", "/a.jpg");
      expect(photos[1]).toHaveAttribute("src", "/b.jpg");
      expect(photos[0]).toHaveAttribute("alt", "");
      act(() => vi.advanceTimersByTime(900));
      expect(container.querySelectorAll("img")).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
