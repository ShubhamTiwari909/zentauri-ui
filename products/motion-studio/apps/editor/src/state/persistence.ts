import { BRAND, loadProject, type Project } from "@motion-studio/core";
import { SAMPLE_PROJECTS, TOUR_PROJECTS } from "@motion-studio/fixtures";
import { del, get, set } from "idb-keyval";
import { create } from "zustand";
import { documentStore, type DocumentSource } from "./document-store";
import { blankProject } from "./edits";

/**
 * Local-first persistence, all in IndexedDB on this device; nothing leaves the browser.
 *
 * - The autosave record is whichever document is open, edited or not, so a reload reopens it.
 * - The library keeps every project edited here. A document joins it on its first edit, and
 *   from then on each autosave updates its entry, so opening another project never loses work.
 * - Projects move in and out of the device as .motionstudio.json files.
 */
const AUTOSAVE_KEY = "motion-studio:autosave:v1";
const LIBRARY_INDEX_KEY = "motion-studio:library:v1";
const libraryKey = (id: string) => `motion-studio:library:v1:${id}`;
const AUTOSAVE_DELAY_MS = 400;

type AutosaveRecord = {
  fileName: string;
  project: Project;
  dirty: boolean;
  source?: DocumentSource;
  savedAt: number;
  /** The library entry this document saves into, once it has been edited. */
  libraryId?: string;
};

export type LibraryEntry = {
  id: string;
  name: string;
  fileName: string;
  layers: number;
  updatedAt: number;
};

type LibraryState = {
  entries: LibraryEntry[];
  /** The library entry the open document saves into; null until its first edit. */
  currentId: string | null;
};

export const useLibrary = create<LibraryState>(() => ({ entries: [], currentId: null }));

const newLibraryId = () => `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const entryFor = (id: string, record: AutosaveRecord): LibraryEntry => ({
  id,
  name: record.project.project.name,
  fileName: record.fileName,
  layers: record.project.elements.length,
  updatedAt: record.savedAt,
});

/** Add or refresh an entry, most recently changed first, and store the index. */
async function putEntry(entry: LibraryEntry) {
  const entries = [entry, ...useLibrary.getState().entries.filter((e) => e.id !== entry.id)];
  useLibrary.setState({ entries });
  await set(LIBRARY_INDEX_KEY, entries);
}

type SaveStatus = {
  state: "idle" | "saving" | "saved" | "error";
  /** A problem to show the user, such as a file that couldn't be opened. */
  message: string | null;
};

export const useSaveStatus = create<SaveStatus>(() => ({ state: "idle", message: null }));

/**
 * Load the library and reopen the last document, if there is one. Returns whether it did.
 * An autosave from before the library existed joins it if it held edits.
 */
export async function restoreAutosave(): Promise<boolean> {
  try {
    const [record, entries] = await Promise.all([
      get<AutosaveRecord>(AUTOSAVE_KEY),
      get<LibraryEntry[]>(LIBRARY_INDEX_KEY),
    ]);
    useLibrary.setState({ entries: entries ?? [] });
    if (!record) return false;
    const load = loadProject(record.project);
    if (!load.ok) return false;
    // An entry deleted since can't be saved into; edits will start a new one.
    let libraryId = entries?.some((entry) => entry.id === record.libraryId)
      ? record.libraryId
      : undefined;
    if (!libraryId && !record.libraryId && record.dirty) {
      libraryId = newLibraryId();
      await set(libraryKey(libraryId), { ...record, libraryId });
      await putEntry(entryFor(libraryId, record));
    }
    // Autosave isn't listening yet, so point the library at this document directly.
    documentStore.getState().open(record.fileName, load, record.source ?? "file");
    useLibrary.setState({ currentId: libraryId ?? null });
    if (record.dirty) documentStore.setState({ dirty: true });
    useSaveStatus.setState({ state: "saved" });
    return true;
  } catch {
    // Private browsing or a blocked database: start from the sample instead.
    return false;
  }
}

/** Set just before opening a library entry, so the open keeps saving into that entry. */
let openingFrom: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let pending = false;
/** The last write started, so a flush can wait for it to land. */
let writing: Promise<void> = Promise.resolve();

type Snapshot = Pick<
  ReturnType<typeof documentStore.getState>,
  "project" | "fileName" | "dirty" | "source" | "past" | "future"
>;

/** Write a document to the autosave slot and, once it has been edited, to its library entry. */
async function persist(snapshot: Snapshot, libraryId: string | null) {
  const { project, fileName, dirty, source, past, future } = snapshot;
  if (!project) return;
  let id = libraryId;
  if (!id && (past.length > 0 || future.length > 0)) {
    id = newLibraryId();
    if (useLibrary.getState().currentId === null) useLibrary.setState({ currentId: id });
  }
  const record: AutosaveRecord = {
    fileName,
    project,
    dirty,
    source,
    savedAt: Date.now(),
    ...(id && { libraryId: id }),
  };
  try {
    // A flush for a document that has since been replaced must not take over the slot.
    if (documentStore.getState().project === project) await set(AUTOSAVE_KEY, record);
    if (id) {
      await set(libraryKey(id), record);
      await putEntry(entryFor(id, record));
    }
    useSaveStatus.setState({ state: "saved", message: null });
  } catch {
    useSaveStatus.setState({
      state: "error",
      message: "Couldn't autosave on this device. Save to a file to keep your work.",
    });
  }
}

/** Save the current project to IndexedDB shortly after every change. */
export function startAutosave() {
  documentStore.subscribe((state, previous) => {
    if (state.openCount !== previous.openCount) {
      // Another document opened. Write the last edits of the one it replaced right away, then
      // point the library at the new one (its own entry if it came from the library, else none)
      // and record it as the open document at once, so a quick reload reopens it.
      clearTimeout(timer);
      if (pending) void persist(previous, useLibrary.getState().currentId);
      pending = false;
      useLibrary.setState({ currentId: openingFrom });
      openingFrom = null;
      void persist(state, useLibrary.getState().currentId);
      return;
    }
    if (state.project === previous.project && state.fileName === previous.fileName) return;
    clearTimeout(timer);
    pending = true;
    useSaveStatus.setState({ state: "saving" });
    timer = setTimeout(() => {
      pending = false;
      writing = persist(documentStore.getState(), useLibrary.getState().currentId);
    }, AUTOSAVE_DELAY_MS);
  });
  // Leaving the page (closing, reloading, switching away) writes any edits still waiting.
  const flush = () => void flushAutosave();
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}

/** Write any edits still waiting, and resolve once the last write has landed. */
export async function flushAutosave() {
  if (pending) {
    clearTimeout(timer);
    pending = false;
    writing = persist(documentStore.getState(), useLibrary.getState().currentId);
  }
  await writing;
}

/* ── Library ─────────────────────────────────────────────────────────────── */

/** Open a project from the library. Returns whether it opened. */
export async function openLibraryEntry(id: string): Promise<boolean> {
  const record = await get<AutosaveRecord>(libraryKey(id)).catch(() => undefined);
  const load = record ? loadProject(record.project) : null;
  if (!record || !load?.ok) {
    useSaveStatus.setState({ state: "error", message: "That project couldn't be read." });
    return false;
  }
  openingFrom = id;
  documentStore.getState().open(record.fileName, load, record.source ?? "file");
  if (record.dirty) documentStore.setState({ dirty: true });
  useSaveStatus.setState({ message: null });
  return true;
}

/** Copy a library project as a new entry, named "… copy". */
export async function duplicateLibraryEntry(id: string) {
  const record = await get<AutosaveRecord>(libraryKey(id)).catch(() => undefined);
  if (!record) return;
  const copyId = newLibraryId();
  const copy: AutosaveRecord = {
    ...record,
    project: {
      ...record.project,
      project: { ...record.project.project, name: `${record.project.project.name} copy` },
    },
    fileName: `${record.fileName}-copy`,
    savedAt: Date.now(),
    libraryId: copyId,
  };
  await set(libraryKey(copyId), copy);
  await putEntry(entryFor(copyId, copy));
}

/**
 * Remove a project from this device. The open document can't be removed: open another first.
 * This can't be undone; the editor asks before calling it.
 */
export async function deleteLibraryEntry(id: string) {
  if (useLibrary.getState().currentId === id) return;
  const entries = useLibrary.getState().entries.filter((entry) => entry.id !== id);
  useLibrary.setState({ entries });
  await del(libraryKey(id));
  await set(LIBRARY_INDEX_KEY, entries);
}

/** Download the project as a .motionstudio.json file. */
export function saveToFile() {
  const { project, fileName } = documentStore.getState();
  if (!project) return;
  const blob = new Blob([`${JSON.stringify(project, null, 2)}\n`], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}${BRAND.projectFileExtension}`;
  link.click();
  URL.revokeObjectURL(url);
  documentStore.getState().markSaved();
}

function stripExtension(name: string) {
  const extension = name.endsWith(BRAND.projectFileExtension)
    ? BRAND.projectFileExtension
    : ".json";
  const stem = name.endsWith(extension) ? name.slice(0, -extension.length) : name;
  return stem || "untitled";
}

/** Read a project file the user picked. Reports problems through the save status. */
export async function openFile(file: File): Promise<boolean> {
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    useSaveStatus.setState({ state: "error", message: `${file.name} isn't valid JSON.` });
    return false;
  }
  const load = loadProject(data);
  if (!load.ok) {
    const first = load.error.issues[0];
    const detail = first ? ` (${first.path.join(".")}: ${first.message})` : "";
    useSaveStatus.setState({
      state: "error",
      message: `${file.name}: ${load.error.message}${detail}`,
    });
    return false;
  }
  if (!allowReplace()) return false;
  documentStore.getState().open(stripExtension(file.name), load);
  useSaveStatus.setState({ message: null });
  return true;
}

const ALL_SAMPLES = { ...SAMPLE_PROJECTS, ...TOUR_PROJECTS };

export type SampleId = keyof typeof ALL_SAMPLES;

const listed = <T extends Record<string, { project: { name: string } }>>(projects: T) =>
  (Object.keys(projects) as (keyof T & SampleId)[]).map((id) => ({
    id,
    name: projects[id]!.project.name,
  }));

/** The sample projects, as the Samples menu lists them. */
export const SAMPLES: { id: SampleId; name: string }[] = listed(SAMPLE_PROJECTS);

/** The feature tour: one short sample per part of Motion Studio, each layer labelled. */
export const TOUR_SAMPLES: { id: SampleId; name: string }[] = listed(TOUR_PROJECTS).map(
  ({ id, name }) => ({ id, name: name.replace(/^Tour: /, "") }),
);

/** Open a sample project. It opens as unsaved work, so saving writes a fresh file. */
export function openSample(id: SampleId) {
  if (!allowReplace()) return;
  documentStore.getState().open(id, loadProject(ALL_SAMPLES[id]), "sample");
  useSaveStatus.setState({ message: null });
}

export function newProject() {
  if (!allowReplace()) return;
  documentStore.getState().open("untitled", { ok: true, project: blankProject() }, "new");
  useSaveStatus.setState({ message: null });
}

export const dismissMessage = () => useSaveStatus.setState({ message: null });

function allowReplace() {
  return (
    import.meta.env.VITE_STUDIO_CLOUD !== "true" ||
    !documentStore.getState().dirty ||
    confirm("Discard unsaved changes?")
  );
}
