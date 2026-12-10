import { cva } from "class-variance-authority";
import {
  zuiKanbanBoardBase,
  zuiKanbanBoardCard,
  zuiKanbanBoardColumn,
} from "../../design-system/kanban-board";

export const kanbanBoardVariants = cva(zuiKanbanBoardBase);
export const kanbanColumnVariants = cva(zuiKanbanBoardColumn);
export const kanbanCardVariants = cva(zuiKanbanBoardCard);
