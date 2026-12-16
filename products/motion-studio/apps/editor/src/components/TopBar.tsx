import { BRAND } from "@motion-studio/core";
import {
  Download,
  ExternalLink,
  FilePlus,
  FolderOpen,
  Library,
  Redo2,
  RefreshCw,
  Save,
  Undo2,
  X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { applyUpdate, useOfflineStore } from "../lib/offline";
import { formatSeconds, msToFrame } from "../lib/time";
import { documentStore, useDocumentStore } from "../state/document-store";
import {
  dismissMessage,
  newProject,
  openFile,
  openSample,
  SAMPLES,
  TOUR_SAMPLES,
  type SampleId,
  saveToFile,
  useSaveStatus,
} from "../state/persistence";
import { repeatIssue } from "@motion-studio/engines";
import { playback, usePlaybackStore, type PreviewEngine } from "../state/playback-store";
import { useSessionStore } from "../state/session-store";

/** Below 1280 px the longer names show short, so the bar fits a 1024 px window. */
const ENGINES: { id: PreviewEngine; label: string; short?: string }[] = [
  { id: "reference", label: "Reference", short: "Ref." },
  { id: "gsap", label: "GSAP" },
  { id: "motion", label: "Motion" },
  { id: "waapi", label: "Web Animations", short: "WAAPI" },
];

const toolButton =
  "flex h-8 items-center gap-1.5 rounded-control px-2 text-label font-semibold text-ink transition-colors hover:bg-row-hover disabled:cursor-not-allowed disabled:text-ink-soft/60 disabled:hover:bg-transparent";

function SaveStatus() {
  const dirty = useDocumentStore((state) => state.dirty);
  const source = useDocumentStore((state) => state.source);
  const { state, message } = useSaveStatus();
  if (message) {
    return (
      <span
        role="alert"
        className="flex min-w-0 items-center gap-1.5 rounded-control border border-error px-2 py-0.5 text-label text-error"
      >
        <span className="truncate" title={message}>
          {message}
        </span>
        <button
          type="button"
          onClick={dismissMessage}
          aria-label="Dismiss message"
          className="shrink-0"
        >
          <X size={12} strokeWidth={2} aria-hidden />
        </button>
      </span>
    );
  }
  const text =
    import.meta.env.VITE_STUDIO_CLOUD === "true"
      ? dirty
        ? "Unsaved · use Projects"
        : "Cloud mode"
      : state === "saving"
        ? "Saving…"
        : state === "error"
          ? "Not autosaved"
          : dirty
            ? "Autosaved · not in a file"
            : source === "file"
              ? "Saved to file"
              : "Not edited yet";
  return (
    <span
      role="status"
      aria-label="Save status"
      className="shrink-0 rounded-control border border-rule px-2 py-0.5 label-caps"
    >
      {text}
    </span>
  );
}

/** Shown once a newer version of the editor has downloaded: reloading saves, then switches. */
function UpdateNotice() {
  const ready = useOfflineStore((state) => state.waiting !== null);
  const [reloading, setReloading] = useState(false);
  if (!ready) return null;
  return (
    <span
      role="status"
      className="flex shrink-0 items-center gap-1.5 rounded-control border border-rule py-px pr-px pl-2 text-label text-ink"
    >
      <RefreshCw size={12} strokeWidth={1.75} aria-hidden />A new version is ready
      <button
        type="button"
        disabled={reloading}
        onClick={() => {
          setReloading(true);
          void applyUpdate();
        }}
        title="Save, then reload into the new version"
        className="rounded-control px-1.5 py-px font-semibold transition-colors hover:bg-row-hover disabled:text-ink-soft"
      >
        {reloading ? "Reloading…" : "Reload"}
      </button>
    </span>
  );
}

export function TopBar({ fileName }: { fileName: string }) {
  const currentMs = usePlaybackStore((state) => state.time);
  const repeat = useDocumentStore((s) =>
    s.project?.timelines.some((t) => (t.playback?.plays ?? 1) > 1),
  );
  const project = useDocumentStore((s) => s.project);
  const waapiBlocked = useMemo(
    () => (repeat && project ? !!repeatIssue(project, "waapi") : false),
    [project, repeat],
  );
  const blocked = (id: PreviewEngine) =>
    project?.depth
      ? id !== "reference"
      : id === "waapi"
        ? waapiBlocked
        : repeat && id !== "reference";
  const engine = usePlaybackStore((state) => state.engine);
  const canUndo = useDocumentStore((state) => state.past.length > 0);
  const canRedo = useDocumentStore((state) => state.future.length > 0);
  const setExportOpen = useSessionStore((state) => state.setExportOpen);
  const libraryOpen = useSessionStore((state) => state.libraryOpen);
  const setLibraryOpen = useSessionStore((state) => state.setLibraryOpen);
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <header className="flex h-12 items-center gap-3 border-b border-rule bg-surface px-4 whitespace-nowrap max-[80rem]:gap-2">
      <span className="shrink-0 text-[0.9375rem] font-[750] [font-stretch:82%] tracking-[0.01em] uppercase">
        {BRAND.name}
      </span>
      {import.meta.env.VITE_STUDIO_DOCS_URL && (
        <a
          href={import.meta.env.VITE_STUDIO_DOCS_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="Motion Studio documentation"
          title="Motion Studio documentation"
          className={toolButton}
        >
          <ExternalLink size={14} aria-hidden />
        </a>
      )}
      <span className="h-5 w-px shrink-0 bg-rule" aria-hidden />

      {/* Below 1280 px the file buttons show only their icons, so the bar fits a 1024 px window;
          their names stay for screen readers and their titles as tooltips. */}
      <div className="flex shrink-0 items-center" role="group" aria-label="File">
        <button
          type="button"
          className={`${toolButton} ${libraryOpen ? "bg-row-hover" : ""}`}
          onClick={() => setLibraryOpen(!libraryOpen)}
          aria-expanded={libraryOpen}
          title={
            import.meta.env.VITE_STUDIO_CLOUD === "true"
              ? "Cloud projects"
              : "Projects kept on this device"
          }
        >
          <Library size={14} strokeWidth={1.75} aria-hidden />
          <span className="max-[80rem]:sr-only">Projects</span>
        </button>
        <button
          type="button"
          className={toolButton}
          onClick={() => newProject()}
          title="New project"
        >
          <FilePlus size={14} strokeWidth={1.75} aria-hidden />
          <span className="max-[80rem]:sr-only">New</span>
        </button>
        <button
          type="button"
          className={toolButton}
          onClick={() => fileInput.current?.click()}
          aria-keyshortcuts="Meta+O"
          title="Open a project file (⌘O)"
        >
          <FolderOpen size={14} strokeWidth={1.75} aria-hidden />
          <span className="max-[80rem]:sr-only">Open</span>
        </button>
        <button
          type="button"
          className={toolButton}
          onClick={saveToFile}
          aria-keyshortcuts="Meta+S"
          title="Save to a file (⌘S)"
        >
          <Save size={14} strokeWidth={1.75} aria-hidden />
          <span className="max-[80rem]:sr-only">Save</span>
        </button>
        <label className="ml-1 flex items-center">
          <span className="sr-only">Open a sample project</span>
          <select
            value=""
            onChange={(event) => {
              const id = event.target.value as SampleId;
              if (id) openSample(id);
            }}
            className="h-8 rounded-control px-1.5 text-label font-semibold text-ink hover:bg-row-hover"
          >
            <option value="" disabled>
              Samples
            </option>
            <optgroup label="Samples">
              {SAMPLES.map((sample) => (
                <option key={sample.id} value={sample.id}>
                  {sample.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Feature tour">
              {TOUR_SAMPLES.map((sample) => (
                <option key={sample.id} value={sample.id}>
                  {sample.name}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void openFile(file);
            event.target.value = "";
          }}
        />
      </div>

      <span
        className="min-w-0 truncate font-mono text-label text-ink-soft"
        title={`${fileName}${BRAND.projectFileExtension}`}
      >
        {fileName}
        {BRAND.projectFileExtension}
      </span>
      <SaveStatus />
      <UpdateNotice />

      <div className="ml-auto flex shrink-0 items-center gap-3">
        <div className="flex items-center" role="group" aria-label="History">
          <button
            type="button"
            className={toolButton}
            disabled={!canUndo}
            onClick={() => documentStore.getState().undo()}
            aria-label="Undo"
            aria-keyshortcuts="Meta+Z"
            title="Undo (⌘Z)"
          >
            <Undo2 size={14} strokeWidth={1.75} aria-hidden />
          </button>
          <button
            type="button"
            className={toolButton}
            disabled={!canRedo}
            onClick={() => documentStore.getState().redo()}
            aria-label="Redo"
            aria-keyshortcuts="Meta+Shift+Z"
            title="Redo (⇧⌘Z)"
          >
            <Redo2 size={14} strokeWidth={1.75} aria-hidden />
          </button>
        </div>

        <fieldset className="flex overflow-hidden rounded-control border border-rule">
          <legend className="sr-only">Preview engine</legend>
          {ENGINES.map(({ id, label, short }, index) => (
            <label
              key={id}
              title={
                blocked(id)
                  ? "Use Reference preview for depth or finite repeats"
                  : `Preview with ${label}`
              }
              className={`flex cursor-pointer items-center px-3 py-1.5 max-[80rem]:px-2 text-label font-semibold text-ink hover:bg-row-hover has-disabled:opacity-50 has-checked:bg-ink has-checked:text-surface has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent ${
                index > 0 ? "border-l border-rule" : ""
              }`}
            >
              <input
                type="radio"
                name="engine"
                value={id}
                disabled={blocked(id)}
                checked={engine === id}
                onChange={() => playback.setEngine(id)}
                className="sr-only"
                aria-label={label}
              />
              {/* The radio is named by its aria-label; the visible name may be the short one. */}
              {short ? (
                <>
                  <span aria-hidden className="max-[80rem]:hidden">
                    {label}
                  </span>
                  <span aria-hidden className="hidden max-[80rem]:inline">
                    {short}
                  </span>
                </>
              ) : (
                label
              )}
            </label>
          ))}
        </fieldset>

        <output
          aria-label="Current time"
          className="min-w-[8.5rem] text-right font-mono text-body font-medium text-time max-[80rem]:min-w-[7.5rem]"
        >
          {formatSeconds(currentMs)} · f{msToFrame(currentMs)}
        </output>

        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="flex h-8 items-center gap-2 rounded-control bg-accent px-3 text-label font-semibold text-surface transition-colors hover:bg-accent/85"
        >
          <Download size={14} strokeWidth={1.75} aria-hidden />
          Export
        </button>
      </div>
    </header>
  );
}
