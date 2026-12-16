import {
  ProjectSchema,
  loadProject,
  type LoadResult,
  type Project,
  type ProjectLoadError,
} from "@motion-studio/core";
import { heroEntrance } from "@motion-studio/fixtures";
import { applyPatches, enablePatches, produceWithPatches, type Patch } from "immer";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

enablePatches();

/** How many changes undo can reach back. */
export const HISTORY_LIMIT = 200;

export type Change = {
  label: string;
  patches: Patch[];
  inverse: Patch[];
  /** Consecutive changes with the same key (one drag, one typing burst) undo as one step. */
  coalesceKey?: string;
};

/** Only a document opened from or saved to a file can be "saved to file". */
export type DocumentSource = "file" | "sample" | "new";

export type DocumentState = {
  fileName: string;
  project: Project | null;
  timingError: string | null;
  loadError: ProjectLoadError | null;
  past: Change[];
  future: Change[];
  /** True once the project differs from the last file saved or opened. */
  dirty: boolean;
  /** Where the open document came from: a file on disk, a sample, or a blank start. */
  source: DocumentSource;
  /** Increments whenever a different document opens. */
  openCount: number;
  /** Apply an undoable edit. A recipe that changes nothing records nothing. */
  change: (
    label: string,
    recipe: (draft: Project) => void,
    options?: { coalesceKey?: string },
  ) => void;
  undo: () => void;
  redo: () => void;
  /** Replace the document (open a file). Clears history. */
  open: (fileName: string, load: LoadResult, source?: DocumentSource) => void;
  /** Record that the current project was written to a file. */
  markSaved: (fileName?: string) => void;
};

/**
 * The document store holds the project: the only state that is saved and undone.
 * History is stored as Immer patches, so undo never copies the whole project.
 */
export function createDocumentStore(fileName: string, load: LoadResult) {
  return createStore<DocumentState>()((set, get) => ({
    fileName,
    timingError: null,
    project: load.ok ? load.project : null,
    loadError: load.ok ? null : load.error,
    past: [],
    future: [],
    dirty: false,
    source: "sample",
    openCount: 0,

    change(label, recipe, options) {
      const { project, past } = get();
      if (!project) return;
      const [next, patches, inverse] = produceWithPatches(project, (draft) => {
        recipe(draft);
        if (project.depth && draft.depth && draft.elements.length < project.elements.length) {
          const remaining = new Set(draft.elements.map((el) => el.id));
          if (draft.depth.layers.some((layer) => !remaining.has(layer.id)))
            draft.depth.layers = draft.depth.layers.filter((layer) => remaining.has(layer.id));
        }
      });
      if (patches.length === 0) return;
      // Ordinary timeline edits can invalidate a repeat, e.g. by deleting the last key.
      if (
        next.depth ||
        (next.timelines.some((t) => t.playback) &&
          patches.some(
            ({ path }) =>
              path[0] === "timelines" ||
              (path[0] === "elements" &&
                path[2] !== "frame" &&
                path[2] !== "style" &&
                path[2] !== "name"),
          ))
      ) {
        const parsed = ProjectSchema.safeParse(next);
        if (!parsed.success) {
          set({ timingError: parsed.error.issues[0]!.message });
          return;
        }
      }

      const last = past.at(-1);
      const coalesceKey = options?.coalesceKey;
      if (coalesceKey !== undefined && last?.coalesceKey === coalesceKey) {
        const merged: Change = {
          label: last.label,
          coalesceKey,
          patches: [...last.patches, ...patches],
          inverse: [...inverse, ...last.inverse],
        };
        set({
          timingError: null,
          project: next,
          past: [...past.slice(0, -1), merged],
          future: [],
          dirty: true,
        });
        return;
      }

      const entry: Change = {
        label,
        patches,
        inverse,
        ...(coalesceKey !== undefined && { coalesceKey }),
      };
      set({
        timingError: null,
        project: next,
        past: [...past, entry].slice(-HISTORY_LIMIT),
        future: [],
        dirty: true,
      });
    },

    undo() {
      const { project, past, future } = get();
      const last = past.at(-1);
      if (!project || !last) return;
      set({
        timingError: null,
        project: applyPatches(project, last.inverse),
        past: past.slice(0, -1),
        future: [last, ...future],
        dirty: true,
      });
    },

    redo() {
      const { project, past, future } = get();
      const next = future[0];
      if (!project || !next) return;
      set({
        timingError: null,
        project: applyPatches(project, next.patches),
        past: [...past, next],
        future: future.slice(1),
        dirty: true,
      });
    },

    open(nextFileName, nextLoad, source = "file") {
      set({
        fileName: nextFileName,
        timingError: null,
        project: nextLoad.ok ? nextLoad.project : null,
        loadError: nextLoad.ok ? null : nextLoad.error,
        past: [],
        future: [],
        dirty: false,
        source,
        openCount: get().openCount + 1,
      });
    },

    markSaved(nextFileName) {
      set({
        dirty: false,
        source: "file",
        ...(nextFileName !== undefined && { fileName: nextFileName }),
      });
    },
  }));
}

/** The editor's document, opened on the sample project until file opening lands. */
export const documentStore = createDocumentStore("hero-entrance", loadProject(heroEntrance));

export function useDocumentStore<T>(selector: (state: DocumentState) => T): T {
  return useStore(documentStore, selector);
}
