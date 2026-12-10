"use client";

import { useId, useState } from "react";
import { flushSync } from "react-dom";
import { usePrefersReducedMotion } from "@zentauri-ui/zentauri-components/hooks/usePrefersReducedMotion";
import {
  KanbanBoard,
  type KanbanColumn,
  type KanbanMove,
} from "@zentauri-ui/zentauri-components/ui/kanban-board";

const initialColumns: KanbanColumn[] = [
  {
    id: "queued",
    title: "Queued",
    cards: [
      { id: "1", title: "Review onboarding" },
      { id: "2", title: "Draft changelog" },
    ],
  },
  {
    id: "started",
    title: "In progress",
    cards: [{ id: "3", title: "Add keyboard shortcuts" }],
  },
  {
    id: "complete",
    title: "Complete",
    cards: [{ id: "4", title: "Update order filters" }],
  },
];

export default function KanbanDemo() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [columns, setColumns] = useState(initialColumns);
  const [board, setBoard] = useState(true);
  const [selected, setSelected] = useState("1");
  const reduceMotion = usePrefersReducedMotion();

  function move({ cardId, fromColumnId, toColumnId, index }: KanbanMove) {
    setColumns((current) => {
      const card = current
        .find((column) => column.id === fromColumnId)
        ?.cards.find((item) => item.id === cardId);
      if (!card) return current;
      return current.map((column) => {
        if (column.id !== fromColumnId && column.id !== toColumnId)
          return column;
        const cards = column.cards.filter((item) => item.id !== cardId);
        if (column.id === toColumnId) cards.splice(index, 0, card);
        return { ...column, cards };
      });
    });
  }

  function changeLayout(next: boolean) {
    if (board === next) return;
    if (reduceMotion || !document.startViewTransition) {
      setBoard(next);
      return;
    }
    document.startViewTransition(() => {
      flushSync(() => setBoard(next));
    });
  }

  function renderCard(card: { id: string; title: string }) {
    return (
      <button
        type="button"
        aria-pressed={selected === card.id}
        onClick={() => setSelected(card.id)}
        className="rounded px-1 text-start aria-pressed:bg-sky-600/15"
        style={{
          viewTransitionName:
            selected === card.id && !reduceMotion ? `task-${id}` : undefined,
        }}
      >
        {card.title}
      </button>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2" role="group" aria-label="Layout">
        <button
          type="button"
          aria-pressed={board}
          onClick={() => changeLayout(true)}
          className="rounded border border-current/20 px-2 py-1 text-sm aria-pressed:bg-current/10"
        >
          Board
        </button>
        <button
          type="button"
          aria-pressed={!board}
          onClick={() => changeLayout(false)}
          className="rounded border border-current/20 px-2 py-1 text-sm aria-pressed:bg-current/10"
        >
          List
        </button>
      </div>
      {board ? (
        <KanbanBoard
          aria-label="Project tasks"
          columns={columns}
          onMove={move}
          renderCard={renderCard}
        />
      ) : (
        <ul
          aria-label="Project tasks"
          className="divide-y divide-current/15 rounded-lg border border-current/15"
        >
          {columns.flatMap((column) =>
            column.cards.map((card) => (
              <li
                key={card.id}
                className="flex justify-between gap-3 p-3 text-sm"
              >
                {renderCard(card)}
                <span className="opacity-75">{column.title}</span>
              </li>
            )),
          )}
        </ul>
      )}
    </div>
  );
}
