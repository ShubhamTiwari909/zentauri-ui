import { Copy, Trash2, X } from "lucide-react";
import { useEffect, useRef } from "react";
import {
  deleteLibraryEntry,
  duplicateLibraryEntry,
  openLibraryEntry,
  useLibrary,
  type LibraryEntry,
} from "../state/persistence";
import { useSessionStore } from "../state/session-store";

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

/** "just now", "5 minutes ago", "yesterday", or a date for anything older than a week. */
function edited(at: number, now = Date.now()) {
  const seconds = Math.round((at - now) / 1000);
  if (seconds > -45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes > -60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relative.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (days > -7) return relative.format(days, "day");
  return new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

const iconButton =
  "grid size-7 place-items-center rounded-control text-ink-soft transition-colors hover:bg-row-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

/** The projects kept in this browser: open one, copy it, or remove it from the device. */
export function LibraryPanel() {
  const entries = useLibrary((state) => state.entries);
  const currentId = useLibrary((state) => state.currentId);
  const setLibraryOpen = useSessionStore((state) => state.setLibraryOpen);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setLibraryOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setLibraryOpen]);

  const open = async (entry: LibraryEntry) => {
    if (entry.id !== currentId && !(await openLibraryEntry(entry.id))) return;
    setLibraryOpen(false);
  };

  const remove = (entry: LibraryEntry) => {
    if (window.confirm(`Delete “${entry.name}” from this device? This can't be undone.`))
      void deleteLibraryEntry(entry.id);
  };

  return (
    <aside
      aria-labelledby="library-heading"
      className="flex h-full w-[24rem] flex-col border-r border-rule bg-surface"
    >
      <div className="flex h-10 shrink-0 items-center border-b border-rule px-4">
        <h2 id="library-heading" className="font-semibold">
          Projects on this device{" "}
          <span className="font-mono text-label text-ink-soft">{entries.length}</span>
        </h2>
        <button
          ref={closeRef}
          type="button"
          onClick={() => setLibraryOpen(false)}
          aria-label="Close projects"
          title="Close (Esc)"
          className="ml-auto grid size-7 place-items-center rounded-control hover:bg-row-hover"
        >
          <X size={14} strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      <p className="shrink-0 border-b border-rule px-4 py-3 text-ink-soft">
        Every project you edit is kept in this browser, so opening another never loses work. Save to
        a file to move one to another device.
      </p>

      {entries.length === 0 ? (
        <p className="px-4 py-6 text-ink-soft">
          Nothing kept yet. Edit a sample or start a new project and it appears here.
        </p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto p-2" aria-label="Projects">
          {entries.map((entry) => {
            const isOpen = entry.id === currentId;
            return (
              <li
                key={entry.id}
                className={`group flex items-center gap-1 rounded-control pr-1 ${
                  isOpen ? "ring-1 ring-accent ring-inset" : "hover:bg-row-hover"
                }`}
              >
                <button
                  type="button"
                  onClick={() => void open(entry)}
                  aria-current={isOpen ? "true" : undefined}
                  className="grid min-w-0 flex-1 gap-0.5 px-3 py-2 text-left"
                >
                  <span className="flex items-baseline gap-2">
                    <span
                      className={`truncate font-semibold ${isOpen ? "text-accent" : "text-ink"}`}
                    >
                      {entry.name}
                    </span>
                    {isOpen && <span className="shrink-0 label-caps text-accent">Open</span>}
                  </span>
                  <span className="truncate font-mono text-label text-ink-soft">
                    {entry.layers} {entry.layers === 1 ? "layer" : "layers"} · edited{" "}
                    {edited(entry.updatedAt)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void duplicateLibraryEntry(entry.id)}
                  aria-label={`Duplicate ${entry.name}`}
                  title="Duplicate"
                  className={iconButton}
                >
                  <Copy size={13} strokeWidth={1.75} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={isOpen}
                  onClick={() => remove(entry)}
                  aria-label={`Delete ${entry.name}`}
                  title={
                    isOpen ? "Open another project to delete this one" : "Delete from this device"
                  }
                  className={`${iconButton} hover:text-error`}
                >
                  <Trash2 size={13} strokeWidth={1.75} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
