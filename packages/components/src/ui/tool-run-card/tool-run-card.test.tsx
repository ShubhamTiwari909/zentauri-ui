import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ToolRunCard } from "./index";

describe("ToolRunCard", () => {
  it("renders all four status labels independently", () => {
    render(
      <>
        <ToolRunCard name="Read order" status="succeeded" />
        <ToolRunCard name="Check stock" status="running" />
        <ToolRunCard name="Get estimate" status="failed" />
        <ToolRunCard name="Summarize order" status="pending" />
      </>,
    );
    expect(
      screen.getAllByRole("status").map((status) => status.textContent),
    ).toEqual(["Succeeded", "Running", "Failed", "Pending"]);
    expect(screen.queryByText("Run details")).not.toBeInTheDocument();
  });

  it("expands run details and renders falsy JSON values", async () => {
    const user = userEvent.setup();
    render(
      <ToolRunCard
        name="Check stock"
        status="succeeded"
        input={null}
        output={false}
      />,
    );
    const summary = screen.getByText("Run details");
    const details = summary.closest("details");
    expect(details).not.toHaveAttribute("open");
    await user.click(summary);
    expect(details).toHaveAttribute("open");
    expect(
      within(screen.getByRole("region", { name: "Input" })).getByText("null"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Output" })).getByText("false"),
    ).toBeInTheDocument();
  });

  it("shows error and retry only for a failed run", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const props = {
      name: "Estimate shipping",
      errorMessage: "Request timed out.",
      onRetry,
    };
    const { rerender } = render(<ToolRunCard {...props} status="failed" />);
    expect(screen.getByText("Request timed out.")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Retry Estimate shipping" }),
    );
    expect(onRetry).toHaveBeenCalledExactlyOnceWith();

    rerender(<ToolRunCard {...props} status="running" />);
    expect(screen.getByRole("status")).toHaveTextContent("Running");
    expect(screen.queryByText("Request timed out.")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Retry Estimate shipping" }),
    ).not.toBeInTheDocument();
  });
});
