import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ToolApprovalCard, toolApprovalCardAppearances } from ".";

describe("ToolApprovalCard", () => {
  it("exposes 26 appearances and reports explicit decisions", () => {
    expect(toolApprovalCardAppearances).toHaveLength(26);
    const onDecision = vi.fn();
    render(
      <ToolApprovalCard
        action="Send update"
        input={{ orderId: "ORD-1047" }}
        onDecision={onDecision}
      />,
    );
    expect(screen.getByText("Tool input")).toBeVisible();
    expect(screen.getByText(/ORD-1047/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Deny" }));
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(onDecision.mock.calls).toEqual([["deny"], ["approve"]]);
  });

  it("disables decisions during submission and shows the resolved state", () => {
    const onDecision = vi.fn();
    const { rerender } = render(
      <ToolApprovalCard
        action="Send update"
        status="submitting"
        onDecision={onDecision}
      />,
    );
    expect(screen.getByRole("button", { name: "Approve" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Deny" })).toBeDisabled();
    rerender(
      <ToolApprovalCard
        action="Send update"
        status="denied"
        onDecision={onDecision}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Denied");
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  });
});
