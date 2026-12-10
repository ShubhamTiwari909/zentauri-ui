import type { VariantProps } from "class-variance-authority";
import type { kanbanBoardVariants } from "./variants";
import type { ComponentPropsWithRef, ReactNode } from "react";

export type KanbanCard = { id: string; title: string };
export type KanbanColumn<T extends KanbanCard = KanbanCard> = {
  id: string;
  title: string;
  cards: readonly T[];
};
export type KanbanMove = {
  cardId: string;
  fromColumnId: string;
  toColumnId: string;
  /** Position in the destination after the card has been removed from its source. */
  index: number;
};
export type KanbanBoardProps<T extends KanbanCard = KanbanCard> = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> &
  VariantProps<typeof kanbanBoardVariants> & {
    columns: readonly KanbanColumn<T>[];
    onMove: (move: KanbanMove) => void;
    renderCard?: (card: T) => ReactNode;
  };
