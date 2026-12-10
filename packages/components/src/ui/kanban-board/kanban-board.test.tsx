import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { KanbanBoard } from ".";

const card = { id: "a-1", title: "Review changes" };
const columns = [
  { id: "queue", title: "Queue", cards: [card] },
  { id: "done", title: "Done", cards: [] },
];

it("moves a card through the native select and announces the destination", () => {
  const onMove = vi.fn();
  render(
    <KanbanBoard appearance="emerald" columns={columns} onMove={onMove} />,
  );
  fireEvent.change(
    screen.getByRole("combobox", { name: "Move Review changes" }),
    { target: { value: "column:done" } },
  );
  expect(document.querySelector('[data-slot="kanban-board"]')).toHaveClass(
    "[--_zui-appearance-accent:var(--zui-color-emerald,#047857)]",
  );
  expect(onMove).toHaveBeenCalledWith({
    cardId: "a-1",
    fromColumnId: "queue",
    toColumnId: "done",
    index: 0,
  });
  expect(screen.getByRole("status")).toHaveTextContent(
    "Moved Review changes to Done, position 1.",
  );
});
