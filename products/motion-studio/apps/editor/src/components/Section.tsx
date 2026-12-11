import type { ReactNode } from "react";

/** One titled band of the inspector, ruled off from the next. */
export function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="shrink-0 border-b border-rule px-4 pt-5 pb-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="label-caps">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export const iconAction =
  "grid size-6 place-items-center rounded-control text-ink-soft transition-colors hover:bg-row-hover hover:text-error";

/** A small text button in a section header, e.g. "Add shadow". */
export const textAction =
  "rounded-control px-1.5 py-0.5 text-label font-semibold text-accent transition-colors hover:bg-row-hover disabled:cursor-not-allowed disabled:text-ink-soft/50 disabled:hover:bg-transparent";
