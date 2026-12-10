import { zuiAccentAppearances } from "./accent-appearances";

export const zuiKanbanBoardBase = "flex min-w-0 gap-3 overflow-x-auto pb-2";
export const zuiKanbanBoardColumn =
  "min-h-44 w-64 shrink-0 rounded-xl border border-[color:var(--zui-kanban-board-border,var(--_zui-kanban-border,#d4d4d8))] bg-[var(--zui-kanban-board-column,var(--_zui-kanban-column,#f4f4f5))] p-3 dark:border-[color:var(--zui-kanban-board-border-dark,var(--_zui-kanban-border,#3f3f46))] dark:bg-[var(--zui-kanban-board-column-dark,var(--_zui-kanban-column,#18181b))]";
export const zuiKanbanBoardCard =
  "flex items-start justify-between gap-2 rounded-lg border border-[color:var(--zui-kanban-board-border,var(--_zui-kanban-border,#d4d4d8))] bg-[var(--zui-kanban-board-card,var(--_zui-kanban-card,#fff))] p-3 dark:border-[color:var(--zui-kanban-board-border-dark,var(--_zui-kanban-border,#3f3f46))] dark:bg-[var(--zui-kanban-board-card-dark,var(--_zui-kanban-card,#27272a))]";

export const zuiKanbanBoardTint =
  "[--_zui-kanban-border:color-mix(in_oklab,var(--_zui-appearance-accent)_32%,#e4e4e7)] [--_zui-kanban-column:color-mix(in_oklab,var(--_zui-appearance-accent)_9%,#f4f4f5)] [--_zui-kanban-card:color-mix(in_oklab,var(--_zui-appearance-accent)_5%,#fff)] dark:[--_zui-kanban-border:color-mix(in_oklab,var(--_zui-appearance-accent)_29%,#3f3f46)] dark:[--_zui-kanban-column:color-mix(in_oklab,var(--_zui-appearance-accent)_9%,#18181b)] dark:[--_zui-kanban-card:color-mix(in_oklab,var(--_zui-appearance-accent)_7%,#27272a)]";

export const zuiKanbanBoardAppearances = {
  default:
    "[--_zui-appearance-accent:initial] [--_zui-kanban-border:initial] [--_zui-kanban-column:initial] [--_zui-kanban-card:initial]",
  outline:
    "[--_zui-kanban-border:var(--zui-kanban-board-outline-border,#a1a1aa)] [--_zui-kanban-column:transparent] [--_zui-kanban-card:transparent] dark:[--_zui-kanban-border:var(--zui-kanban-board-outline-border-dark,#71717a)]",
  subtle:
    "[--_zui-kanban-border:transparent] [--_zui-kanban-column:var(--zui-kanban-board-subtle-column,#fafafa)] [--_zui-kanban-card:var(--zui-kanban-board-subtle-card,#f4f4f5)] dark:[--_zui-kanban-column:var(--zui-kanban-board-subtle-column-dark,#18181b)] dark:[--_zui-kanban-card:var(--zui-kanban-board-subtle-card-dark,#202024)]",
  ...zuiAccentAppearances,
} as const;
