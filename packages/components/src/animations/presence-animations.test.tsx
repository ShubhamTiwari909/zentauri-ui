import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const settings = vi.hoisted(() => ({ reduced: false }));
vi.mock("framer-motion", async () => {
  const { createElement, Fragment, forwardRef } = await import("react");
  const tag = (name: "div" | "li") =>
    forwardRef<HTMLElement, Record<string, unknown>>(
      (
        { initial, animate, exit, layout, layoutId, transition, ...props },
        ref,
      ) =>
        createElement(name, {
          ...props,
          ref,
          "data-layout": JSON.stringify(layout),
          "data-layout-id": layoutId,
          "data-motion-height": JSON.stringify(
            (animate as { height?: number | string })?.height,
          ),
          "data-motion-initial": JSON.stringify(initial),
          "data-motion-exit": JSON.stringify(exit),
          "data-motion-transition": JSON.stringify(transition),
        }),
    );
  const passthrough = ({ children }: { children: React.ReactNode }) =>
    createElement(Fragment, null, children);
  return {
    motion: { div: tag("div"), li: tag("li") },
    AnimatePresence: passthrough,
    LayoutGroup: passthrough,
    useReducedMotion: () => settings.reduced,
  };
});

import { AutoHeightCollapse } from "./auto-height-collapse";
import { ListPresence } from "./list-presence";
import {
  SharedLayoutGroup,
  SharedLayoutTransition,
} from "./shared-layout-transition";
import { StatusTransition } from "./status-transition";

beforeEach(() => {
  settings.reduced = false;
});

it("keeps real list semantics and disables rearrangement motion when requested", () => {
  settings.reduced = true;
  render(
    <ListPresence items={["one", "two"]} getKey={(item) => item}>
      {(item) => item}
    </ListPresence>,
  );
  expect(screen.getByRole("list")).toBeInTheDocument();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  const first = screen.getByText("one");
  expect(first).toHaveAttribute("data-layout", "false");
  expect(first).toHaveAttribute("data-motion-initial", "false");
  expect(first).not.toHaveAttribute("data-motion-exit");
});

it("removes the shared layout identifier for reduced motion", () => {
  const view = () => (
    <SharedLayoutGroup>
      <SharedLayoutTransition layoutId="selected">
        Selected
      </SharedLayoutTransition>
    </SharedLayoutGroup>
  );
  const { rerender } = render(view());
  expect(screen.getByText("Selected")).toHaveAttribute(
    "data-layout-id",
    "selected",
  );
  settings.reduced = true;
  rerender(view());
  expect(screen.getByText("Selected")).not.toHaveAttribute("data-layout-id");
});

it("excludes collapsed content from interaction and exposes it when expanded", () => {
  const view = (open: boolean) => (
    <AutoHeightCollapse open={open} data-testid="region">
      <button>Details</button>
    </AutoHeightCollapse>
  );
  const { rerender } = render(view(false));
  const region = screen.getByTestId("region");
  expect(region).toHaveProperty("inert", true);
  expect(region).toHaveAttribute("data-motion-height", "0");
  expect(screen.queryByRole("button")).toBeNull();
  rerender(view(true));
  expect(region).toHaveProperty("inert", false);
  expect(screen.getByRole("button", { name: "Details" })).toBeVisible();
});

it("updates a single live status immediately, including with reduced motion", () => {
  const { rerender } = render(
    <StatusTransition status="working" label="Saving" />,
  );
  const liveRegion = screen.getByRole("status");
  expect(liveRegion).toHaveTextContent("Saving");
  settings.reduced = true;
  rerender(
    <StatusTransition status="ready" label="Saved">
      <strong>Finished</strong>
    </StatusTransition>,
  );
  expect(screen.getByRole("status")).toBe(liveRegion);
  expect(liveRegion).toHaveTextContent("Saved");
  expect(screen.getByText("Finished")).not.toHaveAttribute(
    "data-motion-transition",
  );
});
