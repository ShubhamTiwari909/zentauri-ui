import { zuiAccentAppearances } from "../../design-system/accent-appearances";
import { cva } from "class-variance-authority";
import {
  zuiKanbanBoardAppearances,
  zuiKanbanBoardBase,
  zuiKanbanBoardTint,
  zuiKanbanBoardCard,
  zuiKanbanBoardColumn,
} from "../../design-system/kanban-board";

export const kanbanBoardVariants = cva(zuiKanbanBoardBase, {
  variants: { appearance: zuiKanbanBoardAppearances },
  defaultVariants: { appearance: "default" },
  compoundVariants: [
    {
      appearance: Object.keys(
        zuiAccentAppearances,
      ) as (keyof typeof zuiAccentAppearances)[],
      class: zuiKanbanBoardTint,
    },
  ],
});

export type KanbanBoardAppearance = keyof typeof zuiKanbanBoardAppearances;
export const kanbanBoardAppearances = Object.keys(
  zuiKanbanBoardAppearances,
) as KanbanBoardAppearance[];
export const kanbanColumnVariants = cva(zuiKanbanBoardColumn);
export const kanbanCardVariants = cva(zuiKanbanBoardCard);
