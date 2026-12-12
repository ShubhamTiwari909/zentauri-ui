import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";

import { ReleaseBeaconAnimated } from "./animated";
import { ReleaseBeacon } from "./index";

describe("ReleaseBeacon", () => {
  it("presents a completed release and forwards its ref and native props", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <ReleaseBeacon
        ref={ref}
        id="production-release"
        environment="Production"
        version="v2.8.1"
        liveLabel="Live"
      />,
    );

    const beacon = screen.getByRole("status");
    expect(ref.current).toBe(beacon);
    expect(beacon).toHaveAttribute("id", "production-release");
    expect(within(beacon).getByText("Release ready")).toBeInTheDocument();
    expect(within(beacon).getByText("Production · v2.8.1")).toBeInTheDocument();
    expect(within(beacon).getByText("Live")).toBeInTheDocument();
    expect(beacon.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("renders an optional metadata value on its own and omits an unconfirmed live label", () => {
    render(<ReleaseBeacon title="Preview ready" version="v2.8.1-rc.1" />);

    expect(screen.getByRole("status")).toHaveTextContent("Preview ready");
    expect(screen.getByText("v2.8.1-rc.1")).toBeInTheDocument();
    expect(screen.queryByText("Live")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).not.toHaveTextContent("·");
  });

  it("uses the same completed markup when animation is disabled", () => {
    const { container, rerender } = render(<ReleaseBeacon liveLabel="Live" />);
    const expected = container.innerHTML;

    rerender(<ReleaseBeaconAnimated animation="none" liveLabel="Live" />);

    expect(container.innerHTML).toBe(expected);
  });
});
