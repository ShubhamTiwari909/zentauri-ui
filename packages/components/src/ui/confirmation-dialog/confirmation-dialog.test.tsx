import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmationDialog } from "./index";

const labels = {
  title: "Delete this project?",
  description: "Its reports will be removed.",
  triggerLabel: "Delete project",
  confirmLabel: "Delete project",
  pendingLabel: "Deleting…",
  errorMessage: "Delete failed. Try again.",
};

function openDialog() {
  return screen.getByRole("alertdialog", { name: labels.title });
}

describe("ConfirmationDialog", () => {
  it("focuses Cancel, traps keyboard focus, and restores focus after Escape", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <ConfirmationDialog
        {...labels}
        appearance="teal"
        onConfirm={onConfirm}
      />,
    );

    const opener = screen.getByRole("button", { name: labels.triggerLabel });
    expect(opener).toHaveClass("min-h-10", "px-3", "py-2");
    await user.click(opener);
    const dialog = openDialog();
    expect(dialog).toHaveAccessibleDescription(labels.description);
    expect(dialog).toHaveClass(
      "bg-[var(--zui-confirmation-dialog-teal-bg,#f0fdfa)]",
    );
    expect(
      within(dialog).getByRole("button", { name: "Cancel" }),
    ).toHaveFocus();
    await user.tab({ shift: true });
    expect(
      within(dialog).getByRole("button", { name: labels.confirmLabel }),
    ).toHaveFocus();

    const backdrop = document.querySelector('[data-slot="modal-overlay"]');
    expect(backdrop).toBeInstanceOf(HTMLElement);
    fireEvent.click(backdrop as HTMLElement);
    expect(dialog).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(dialog).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("blocks duplicate submissions and dismissal while pending, then restores focus", async () => {
    const user = userEvent.setup();
    let finish!: () => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    render(<ConfirmationDialog {...labels} onConfirm={onConfirm} />);

    const opener = screen.getByRole("button", { name: labels.triggerLabel });
    await user.click(opener);
    const dialog = openDialog();
    const confirm = within(dialog).getByRole("button", {
      name: labels.confirmLabel,
    });
    await user.dblClick(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveAttribute("aria-disabled", "true");
    expect(confirm).toHaveFocus();
    expect(within(dialog).getByRole("status")).toHaveTextContent(
      labels.pendingLabel,
    );

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await user.keyboard("{Escape}");
    expect(dialog).toBeInTheDocument();
    await act(async () => finish());
    expect(dialog).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("announces a rejected action, re-enables the controls, and lets the user retry", async () => {
    const user = userEvent.setup();
    const onConfirm = vi
      .fn()
      .mockRejectedValueOnce(new Error("Request failed"))
      .mockResolvedValueOnce(undefined);
    render(
      <ConfirmationDialog {...labels} defaultOpen onConfirm={onConfirm} />,
    );

    const dialog = openDialog();
    const action = within(dialog).getByRole("button", {
      name: labels.confirmLabel,
    });
    await user.click(action);
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      labels.errorMessage,
    );
    expect(action).not.toHaveAttribute("aria-disabled");
    await user.click(action);
    expect(dialog).not.toBeInTheDocument();
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it("keeps a reopened controlled dialog open when an earlier request resolves", async () => {
    const user = userEvent.setup();
    let finish!: () => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const onOpenChange = vi.fn();
    const dialog = (open: boolean) => (
      <ConfirmationDialog
        {...labels}
        open={open}
        onConfirm={onConfirm}
        onOpenChange={onOpenChange}
      />
    );
    const { rerender } = render(dialog(true));

    await user.click(
      within(openDialog()).getByRole("button", { name: labels.confirmLabel }),
    );
    rerender(dialog(false));
    rerender(dialog(true));
    await user.click(
      within(openDialog()).getByRole("button", { name: labels.pendingLabel }),
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(openDialog()).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
