import { Reviewer } from "./integration/Reviewer";
import { loadExportOptions, OPTIONS_KEY } from "../lib/export-options";
import type { Project } from "@motion-studio/core";
import {
  createDelivery,
  type Manifest,
  type IntegrationMode,
  EXPORT_TARGETS,
  analyzeExport,
  type ExportReport,
  exportProject,
  formatBundle,
  GSAP_VERSION,
  MOTION_VERSION,
  zipBundle,
  type Engine,
  type ExportBundle,
  type ExportFile,
  type ExportImageAsset,
  type ExportOptions,
  type Framework,
  type Language,
  type Styling,
} from "@motion-studio/exporters";
import { Check, Copy, Download, FileArchive, X } from "lucide-react";
import {MediaPanel} from "./media/MediaPanel";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSessionStore } from "../state/session-store";

const FRAMEWORKS: { id: Framework; label: string }[] = [
  { id: "vanilla", label: "Vanilla" },
  { id: "react", label: "React" },
  { id: "vue", label: "Vue" },
  { id: "svelte", label: "Svelte" },
  { id: "astro", label: "Astro" },
];
const STYLINGS: { id: Styling; label: string }[] = [
  { id: "css", label: "CSS" },
  { id: "tailwind", label: "Tailwind v4" },
  { id: "modules", label: "CSS Modules" },
];

/** Does the framework export with this styling? CSS Modules suit React and Vue (ADR 0021). */
const supports = (framework: Framework, styling: Styling) =>
  EXPORT_TARGETS.some((target) => target.framework === framework && target.styling === styling);
const frameworkName = (framework: Framework) =>
  FRAMEWORKS.find((option) => option.id === framework)?.label ?? framework;
const ENGINES: { id: Engine; label: string }[] = [
  { id: "gsap", label: `GSAP ${GSAP_VERSION}` },
  { id: "motion", label: `Motion ${MOTION_VERSION}` },
  { id: "waapi", label: "Web Animations" },
  { id: "keyframes", label: "CSS keyframes" },
];
type ImageMode = NonNullable<ExportOptions["images"]>;
const IMAGES: { id: ImageMode; label: string }[] = [
  { id: "embedded", label: "Embed in code" },
  { id: "separate", label: "Separate assets" },
];
const LANGUAGES: { id: Language; label: string }[] = [
  { id: "js", label: "JavaScript" },
  { id: "ts", label: "TypeScript" },
];

function Choice<T extends string>({
  label,
  name,
  value,
  options,
  onChange,
  unavailable = () => null,
}: {
  label: string;
  name: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
  /** Why an option can't be chosen with the other choices, or null when it can. */
  unavailable?: (id: T) => string | null;
}) {
  return (
    <fieldset className="contents">
      <legend className="sr-only">{label}</legend>
      <span className="label-caps" aria-hidden>
        {label}
      </span>
      <div className="flex w-fit max-w-full flex-wrap overflow-hidden rounded-control border border-rule">
        {options.map((option, index) => {
          const reason = unavailable(option.id);
          return (
            <label
              key={option.id}
              title={reason ?? undefined}
              className={`relative cursor-pointer px-3 py-1 text-label font-semibold text-ink hover:bg-row-hover has-checked:bg-ink has-checked:text-surface has-disabled:cursor-not-allowed has-disabled:text-ink-soft/50 has-disabled:hover:bg-transparent has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent ${
                index > 0 ? "border-l border-rule" : ""
              }`}
            >
              <input
                type="radio"
                name={name}
                value={option.id}
                checked={value === option.id}
                disabled={reason !== null}
                onChange={() => onChange(option.id)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

const baseName = (path: string) => path.split("/").at(-1)!;
const folderOf = (path: string) => path.split("/").slice(0, -1).join("/");

/** Files by folder, the project root first, then folders in path order. */
type ExportEntry = ExportFile | ExportImageAsset;

function folders(files: ExportEntry[]) {
  const groups = new Map<string, ExportEntry[]>();
  const sorted = [...files].sort((a, b) => {
    const depth = folderOf(a.path).localeCompare(folderOf(b.path));
    return depth !== 0 ? depth : a.path.localeCompare(b.path);
  });
  for (const file of sorted) {
    const folder = folderOf(file.path);
    groups.set(folder, [...(groups.get(folder) ?? []), file]);
  }
  return [...groups];
}

type Mode = "standalone" | IntegrationMode;
type Result = {
  mode: Mode;
  manifest?: Manifest;
  report: ExportReport;
  bundle: ExportBundle;
  formatted: boolean;
};

/**
 * The export side sheet: a runnable project for the current animation, formatted with Prettier.
 * Browse its files, copy or download one, or download the whole project as a ZIP. Esc closes
 * it. It doesn't block the editor.
 */
/** Names as a sentence lists them: "A", "A and B", "A, B and C". */
const spoken = (names: string[]) =>
  names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

export function ExportPanel({ project }: { project: Project }) {
  const setExportOpen = useSessionStore((state) => state.setExportOpen);
  const [mode, setMode] = useState<Mode>("standalone");
  const [failure, setFailure] = useState<{ mode: Mode; report: ExportReport; message: string }>();
  const [result, setResult] = useState<Result | null>(null);
  const [options, setOptions] = useState<ExportOptions>(loadExportOptions);
  const [active, setActive] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [noScript, setNoScript] = useState(false);
  const [accepted, setAccepted] = useState<ExportReport | null>(null);
  const report = useMemo(
    () => analyzeExport(project, options, { noScript }),
    [project, options, noScript],
  );
  const blocked =
    report.decision === "block" || (report.decision === "review" && accepted !== report);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;
    if (blocked) return;
    if (mode !== "standalone") {
      createDelivery(project, options, mode, { noScript, acceptApproximation: accepted === report })
        .then((bundle) => {
          if (!cancelled)
            setResult({ mode, report, bundle, formatted: true, manifest: bundle.manifest });
        })
        .catch((error: Error) => {
          if (!cancelled) setFailure({ mode, report, message: error.message });
        });
      return () => {
        cancelled = true;
      };
    }
    const raw = exportProject(project, options, {
      noScript,
      acceptApproximation: accepted === report,
    });
    formatBundle(raw)
      .then((bundle) => !cancelled && setResult({ mode, report, bundle, formatted: true }))
      .catch(() => !cancelled && setResult({ mode, report, bundle: raw, formatted: false }));
    return () => {
      cancelled = true;
    };
  }, [project, options, report, blocked, noScript, accepted, mode]);

  const choose = (next: Partial<ExportOptions>) => {
    const merged = { ...options, ...next };
    // A framework that doesn't take the current styling (CSS Modules) falls back to plain CSS.
    if (!supports(merged.framework, merged.styling)) merged.styling = "css";
    setOptions(merged);
    setActive(null);
    localStorage.setItem(OPTIONS_KEY, JSON.stringify(merged));
  };

  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setExportOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [setExportOpen]);

  // A result for an older version of the project counts as still formatting.
  const ready = !blocked && result?.report === report && result.mode === mode ? result : null;
  const unavailable =
    !ready && failure?.report === report && failure.mode === mode ? failure.message : null;
  const bundle = ready?.bundle ?? null;
  // The animation leads: animation.js for Vanilla, the component for React, the script elsewhere.
  const files: ExportEntry[] = [...(bundle?.files ?? []), ...(bundle?.imageAssets?.files ?? [])];
  const entry =
    files.find((candidate) => candidate.path === active) ??
    files.find((candidate) => candidate.path === bundle?.main) ??
    files[0];
  const file = entry && "contents" in entry ? entry : undefined;
  const asset = entry && "bytes" in entry ? entry : undefined;
  const lines = file?.contents.replace(/\n$/, "").split("\n") ?? [];
  const buildFree = bundle?.buildFree ?? false;

  const copy = async (target: ExportFile) => {
    await navigator.clipboard.writeText(target.contents);
    setCopied(target.path);
    setTimeout(() => setCopied((current) => (current === target.path ? null : current)), 1600);
  };

  return (
    <aside
      aria-labelledby="export-heading"
      className="absolute inset-y-0 right-0 z-20 flex w-[min(50rem,100%)] flex-col border-l border-rule bg-surface"
    >
      <div className="flex h-10 shrink-0 items-center border-b border-rule px-4">
        <h2 id="export-heading" className="font-semibold">
          Export{" "}
          {bundle && <span className="font-mono text-label text-ink-soft">· {bundle.name}/</span>}
        </h2>
        <MediaPanel project={project}/>
        <button
          ref={closeRef}
          type="button"
          onClick={() => setExportOpen(false)}
          aria-label="Close export"
          title="Close (Esc)"
          className="ml-auto grid size-7 place-items-center rounded-control hover:bg-row-hover"
        >
          <X size={14} strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      <div className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-b border-rule px-4 py-3">
        <Choice<Mode>
          label="Output"
          name="export-mode"
          value={mode}
          options={[
            { id: "standalone", label: "Standalone" },
            { id: "component", label: "Component" },
            { id: "binding", label: "Binding · experimental" },
          ]}
          onChange={(value) => {
            setMode(value);
            setActive(null);
            setFailure(undefined);
          }}
        />
        <Choice
          label="Framework"
          name="export-framework"
          value={options.framework}
          options={FRAMEWORKS}
          onChange={(framework) => choose({ framework })}
        />
        <Choice
          label="Styling"
          name="export-styling"
          value={options.styling}
          options={STYLINGS}
          onChange={(styling) => choose({ styling })}
          unavailable={(styling) =>
            supports(options.framework, styling)
              ? null
              : `${frameworkName(options.framework)} exports use CSS or Tailwind; CSS Modules are for React and Vue.`
          }
        />
        <Choice
          label="Engine"
          name="export-engine"
          value={options.engine}
          options={ENGINES}
          onChange={(engine) => choose({ engine })}
        />
        <Choice
          label="Language"
          name="export-language"
          value={options.language}
          options={LANGUAGES}
          onChange={(language) => choose({ language })}
        />
        <Choice
          label="Images"
          name="export-images"
          value={options.images ?? "embedded"}
          options={IMAGES}
          onChange={(images) => choose({ images })}
        />
      </div>

      <div className="max-h-[30%] shrink-0 overflow-y-auto border-b border-rule px-4 py-2.5 text-label">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong role="status">
            {blocked
              ? report.decision === "review"
                ? "Review required"
                : "Export blocked"
              : report.requiresScript
                ? "JavaScript required"
                : "Runs without JavaScript"}
          </strong>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={noScript}
              onChange={(event) => setNoScript(event.target.checked)}
            />
            Require no JavaScript
          </label>
        </div>
        {unavailable && <p role="alert">{unavailable}</p>}
        {ready?.manifest && (
          <p className="mt-1">
            {ready.manifest.instructions} {ready.manifest.cleanup}
          </p>
        )}
        {ready?.manifest?.mode === "binding" && (
          <Reviewer
            key={ready.manifest.artifactDigest}
            manifest={ready.manifest}
            project={project}
          />
        )}
        {report.issues.map((issue, index) => (
          <p key={index} className="mt-1">
            {issue.message} {issue.suggestion}
            {issue.elementId && (
              <button
                type="button"
                className="ml-2 underline"
                onClick={() => {
                  const session = useSessionStore.getState();
                  if (issue.timelineId) session.setActiveTimeline(issue.timelineId);
                  session.select(issue.elementId!);
                  setExportOpen(false);
                }}
              >
                Show layer {project.elements.find((el) => el.id === issue.elementId)?.name}
              </button>
            )}
          </p>
        ))}
        {report.decision === "review" && (
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={accepted === report}
              onChange={(event) => setAccepted(event.target.checked ? report : null)}
            />
            Accept these approximations
          </label>
        )}
        {report.sampled.length > 0 && (
          <p>
            Sampled motion ·{" "}
            {report.sampled
              .map((feature) => (feature === "spring" ? "spring curves" : "motion paths"))
              .join(", ")}
          </p>
        )}
        {!blocked && bundle && bundle.install.length > 0 && (
          <p className="text-ink-soft">
            Add to an existing project with{" "}
            <code className="font-mono text-ink">npm install {bundle.install.join(" ")}</code>
          </p>
        )}
        {blocked && report.omittedIds.length > 0 && (
          <p>
            Omitted ·{" "}
            {spoken(
              report.omittedIds.map(
                (id) =>
                  project.elements.find((el) => el.id === id)?.name ??
                  project.timelines.find((timeline) => timeline.id === id)?.name ??
                  id,
              ),
            )}
          </p>
        )}
        {!!bundle?.imageAssets?.kept.length && (
          <span className="block text-ink-soft">
            Original image sources kept for {spoken(bundle.imageAssets.kept)}. Only supported
            embedded images are saved as files.
          </span>
        )}
        {bundle && bundle.leftOut.layers.length > 0 && (
          <span className="block text-ink-soft">
            Hidden, so not exported: {spoken(bundle.leftOut.layers)}.
            {bundle.leftOut.timelines.length > 0 &&
              ` ${spoken(bundle.leftOut.timelines)} ${bundle.leftOut.timelines.length === 1 ? "is" : "are"} left out too, as a hidden layer triggers ${bundle.leftOut.timelines.length === 1 ? "it" : "them"}.`}
          </span>
        )}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[min(35%,13rem)_minmax(0,1fr)]">
        <nav aria-label="Files" className="min-h-0 overflow-y-auto border-r border-rule py-2">
          <div role="tablist" aria-orientation="vertical" aria-label="Files">
            {folders(files).map(([folder, files]) => (
              <div key={folder || "root"} className="mb-1">
                {folder && (
                  <p className="truncate px-4 pt-2 pb-1 font-mono text-label text-ink-soft">
                    {folder}/
                  </p>
                )}
                {files.map((candidate) => {
                  const selected = candidate.path === entry?.path;
                  return (
                    <button
                      key={candidate.path}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={candidate.path}
                      title={candidate.path}
                      onClick={() => setActive(candidate.path)}
                      style={{ paddingLeft: 16 + (folder ? 12 : 0) }}
                      className={`flex h-7 w-full items-center truncate pr-3 text-left font-mono text-label ${
                        selected
                          ? "text-accent ring-1 ring-accent ring-inset"
                          : "text-ink hover:bg-row-hover"
                      }`}
                    >
                      {baseName(candidate.path)}
                      {candidate.path === bundle?.main && (
                        <span className="ml-auto pl-2 label-caps text-accent">Main</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </nav>

        <div className="flex min-h-0 flex-col">
          <div className="flex h-9 shrink-0 items-center gap-1 border-b border-rule pr-2 pl-4">
            <span className="truncate font-mono text-label text-ink">{entry?.path ?? ""}</span>
            {entry && (
              <div className="ml-auto flex shrink-0 items-center gap-1">
                {file && (
                  <button
                    type="button"
                    onClick={() => void copy(file)}
                    className="flex h-7 items-center gap-1.5 rounded-control px-2 text-label font-semibold hover:bg-row-hover"
                  >
                    {copied === file.path ? (
                      <Check size={13} strokeWidth={2} aria-hidden />
                    ) : (
                      <Copy size={13} strokeWidth={1.75} aria-hidden />
                    )}
                    {copied === file.path ? "Copied" : "Copy"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    download(
                      baseName(entry.path),
                      "bytes" in entry ? entry.bytes : entry.contents,
                      "bytes" in entry ? entry.mimeType : "text/plain",
                    )
                  }
                  className="flex h-7 items-center gap-1.5 rounded-control px-2 text-label font-semibold hover:bg-row-hover"
                >
                  <Download size={13} strokeWidth={1.75} aria-hidden />
                  Download
                </button>
              </div>
            )}
          </div>
          <div
            role="tabpanel"
            aria-label={entry?.path ?? "Loading"}
            className="min-h-0 flex-1 overflow-auto bg-raised"
          >
            {blocked ? (
              <p className="p-4 text-ink-soft">Resolve the export check to generate files.</p>
            ) : unavailable ? (
              <p className="p-4">Choose a compatible target or select Standalone.</p>
            ) : !ready ? (
              <p className="p-4 text-ink-soft">Formatting with Prettier…</p>
            ) : asset ? (
              <p className="p-4 text-label text-ink-soft">
                Image asset ·{" "}
                <span className="font-mono">{asset.bytes.byteLength.toLocaleString()} bytes</span>
              </p>
            ) : (
              <div className="flex min-w-fit py-3 font-mono text-label leading-5 [font-variant-ligatures:none]">
                <pre
                  aria-hidden
                  className="sticky left-0 shrink-0 border-r border-rule-faint bg-raised pr-3 pl-4 text-right text-ink-soft/70 select-none"
                >
                  {lines.map((_, index) => index + 1).join("\n")}
                </pre>
                <pre className="pr-4 pl-3 text-ink">
                  <code>{file?.contents}</code>
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 border-t border-rule px-4 py-3">
        <p className="text-label text-ink-soft">
          {blocked || unavailable
            ? "No files generated."
            : mode !== "standalone"
              ? "Read motion-manifest.json before copying files into your app."
              : ready && !ready.formatted
                ? "Prettier didn't load, so these files are unformatted. They still run."
                : buildFree
                  ? "Unzip and run npm run dev, or serve the folder with any static server. Nothing to build."
                  : "Unzip, then npm install and npm run dev. The README explains how to use it in your own project."}
        </p>
        <button
          type="button"
          disabled={!bundle || blocked}
          onClick={() =>
            bundle && download(`${bundle.name}.zip`, zipBundle(bundle), "application/zip")
          }
          className="ml-auto flex h-8 shrink-0 items-center gap-2 rounded-control bg-accent px-3 text-label font-semibold text-surface hover:bg-accent/85 disabled:opacity-50"
        >
          <FileArchive size={14} strokeWidth={1.75} aria-hidden />
          Download ZIP{bundle ? ` · ${files.length} files` : ""}
        </button>
      </div>
    </aside>
  );
}
