import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ReleaseBeaconAnimated } from "./animated";

describe("ReleaseBeaconAnimated with reduced motion", () => {
  it("immediately settles the panel and draws the completed check", async () => {
    render(<ReleaseBeaconAnimated />);

    const beacon = screen.getByRole("status");
    const panel = beacon.firstElementChild;
    const check = beacon.querySelector("path");

    await waitFor(() => {
      expect(panel).toHaveStyle({ opacity: "1", transform: "none" });
      expect(check).toHaveAttribute("stroke-dasharray", "1 1");
    });
  });
});
