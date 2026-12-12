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
    const { container, rerender } = render(
      <ReleaseBeacon appearance="violet" liveLabel="Live" />,
    );
    const expected = container.innerHTML;

    rerender(
      <ReleaseBeaconAnimated
        animation="none"
        appearance="violet"
        liveLabel="Live"
      />,
    );

    expect(container.innerHTML).toBe(expected);
  });

  it("defaults to emerald and scopes the palette to each instance", () => {
    render(
      <>
        <ReleaseBeacon aria-label="Default" />
        <ReleaseBeacon appearance="blue" aria-label="Blue" />
        <ReleaseBeacon appearance="slate" aria-label="Slate" />
      </>,
    );

    expect(
      screen.getByRole("status", { name: "Default" }).firstElementChild,
    ).toHaveClass(
      "[--_zui-release-beacon-accent:var(--zui-release-beacon-emerald-accent,#196343)]",
    );
    expect(
      screen.getByRole("status", { name: "Blue" }).firstElementChild,
    ).toHaveClass(
      "[--_zui-release-beacon-accent:var(--zui-release-beacon-blue-accent,#174f9b)]",
    );
    expect(
      screen.getByRole("status", { name: "Slate" }).firstElementChild,
    ).toHaveClass(
      "[--_zui-release-beacon-accent:var(--zui-release-beacon-slate-accent,#394956)]",
    );
  });
});
