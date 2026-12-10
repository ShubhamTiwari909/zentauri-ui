"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { cn } from "../../lib/utils";
import type { KanbanBoardProps, KanbanCard } from "./types";
import {
  kanbanBoardVariants,
  kanbanCardVariants,
  kanbanColumnVariants,
} from "./variants";

export function KanbanBoardBase<T extends KanbanCard>({
  appearance = "default",
  columns,
  onMove,
  renderCard,
  className,
  ...props
}: KanbanBoardProps<T>) {
  const id = useId();
  const drag = useRef<{ cardId: string; columnId: string } | null>(null);
  const controls = useRef(new Map<string, HTMLSelectElement>());
  const pendingFocus = useRef<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  useLayoutEffect(() => {
    if (pendingFocus.current === null) return;
    controls.current.get(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  }, [columns]);

  function move(
    cardId: string,
    fromId: string,
    toId: string,
    beforeId?: string,
    restoreFocus = false,
  ) {
    const from = columns.find((column) => column.id === fromId);
    const to = columns.find((column) => column.id === toId);
    const card = from?.cards.find((item) => item.id === cardId);
    if (!from || !to || !card || beforeId === cardId) return;
    const remaining = to.cards.filter((item) => item.id !== cardId);
    const beforeIndex = remaining.findIndex((item) => item.id === beforeId);
    const index = beforeIndex < 0 ? remaining.length : beforeIndex;
    if (from.id === to.id && from.cards[index]?.id === cardId) return;

    if (restoreFocus) pendingFocus.current = cardId;
    onMove({ cardId, fromColumnId: fromId, toColumnId: toId, index });
    setAnnouncement(
      `Moved ${card.title} to ${to.title}, position ${index + 1}.`,
    );
  }

  function drop(event: DragEvent, columnId: string, beforeId?: string) {
    const source = drag.current;
    if (!source) return;
    event.preventDefault();
    event.stopPropagation();
    drag.current = null;
    move(source.cardId, source.columnId, columnId, beforeId);
  }

  return (
    <div
      {...props}
      className={cn(
        kanbanBoardVariants({ appearance: appearance ?? "default" }),
        className,
      )}
      data-slot="kanban-board"
      data-appearance={appearance ?? "default"}
    >
      {columns.map((column, columnIndex) => (
        <section
          key={column.id}
          className={kanbanColumnVariants()}
          aria-labelledby={`${id}-${columnIndex}`}
          onDragOver={(event) => {
            if (drag.current) event.preventDefault();
          }}
          onDrop={(event) => drop(event, column.id)}
        >
          <h3
            id={`${id}-${columnIndex}`}
            className="mb-3 flex items-baseline justify-between gap-2 text-sm font-semibold"
          >
            {column.title}{" "}
            <span className="font-normal tabular-nums">
              {column.cards.length}
            </span>
          </h3>
          <ul className="space-y-2">
            {column.cards.map((card, index) => (
              <li
                key={card.id}
                className={kanbanCardVariants()}
                onDrop={(event) => drop(event, column.id, card.id)}
              >
                <div className="min-w-0 flex-1 text-sm">
                  {renderCard ? renderCard(card) : card.title}
                </div>
                <div className="flex items-center gap-1">
                  <span
                    aria-hidden="true"
                    draggable
                    className="cursor-grab select-none px-1 active:cursor-grabbing"
                    onDragStart={(event) => {
                      drag.current = { cardId: card.id, columnId: column.id };
                      event.dataTransfer.setData("text/plain", card.id);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => {
                      drag.current = null;
                    }}
                  >
                    ⠿
                  </span>
                  <select
                    ref={(node) => {
                      if (node) controls.current.set(card.id, node);
                      else controls.current.delete(card.id);
                    }}
                    aria-label={`Move ${card.title}`}
                    className="max-w-16 rounded border border-current/20 bg-transparent px-1 py-0.5 text-xs"
                    value=""
                    onChange={(event) => {
                      const target = event.currentTarget.value;
                      if (target === "earlier")
                        move(
                          card.id,
                          column.id,
                          column.id,
                          column.cards[index - 1]?.id,
                          true,
                        );
                      else if (target === "later")
                        move(
                          card.id,
                          column.id,
                          column.id,
                          column.cards[index + 2]?.id,
                          true,
                        );
                      else if (target)
                        move(
                          card.id,
                          column.id,
                          target.slice(7),
                          undefined,
                          true,
                        );
                    }}
                  >
                    <option value="" disabled>
                      Move
                    </option>
                    <option value="earlier" disabled={index === 0}>
                      Move up
                    </option>
                    <option
                      value="later"
                      disabled={index === column.cards.length - 1}
                    >
                      Move down
                    </option>
                    {columns
                      .filter((target) => target.id !== column.id)
                      .map((target) => (
                        <option key={target.id} value={`column:${target.id}`}>
                          {target.title}
                        </option>
                      ))}
                  </select>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
