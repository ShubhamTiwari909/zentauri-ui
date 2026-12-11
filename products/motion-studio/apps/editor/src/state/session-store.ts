import { create } from "zustand";
import type { KeyClipboard, KeyRef } from "./edits";

export type KeySelection = KeyRef;

/** Session state: selection, clipboard and view options. Never saved, never undone. */
type SessionState = {
  /** The primary selected layer: the one the inspector edits and the last one clicked. */
  selectedId: string | null;
  /** Every selected layer, primary last. */
  selectedIds: string[];
  /** Selected keyframes. They may span tracks and elements (box select). */
  selectedKeys: KeySelection[];
  selectedMarkerId: string | null;
  clipboard: KeyClipboard | null;
  /** Snap dragged keys and markers to the playhead, markers, keys and footage lines. */
  snapping: boolean;
  exportOpen: boolean;
  /** The list of projects kept on this device. */
  libraryOpen: boolean;
  /**
   * The timeline being edited and played (schema v4: load, hover and click timelines). Null, or
   * an id no longer in the project, means the first load timeline.
   */
  activeTimelineId: string | null;
  setActiveTimeline: (id: string | null) => void;
  /** Try mode: the canvas runs as a live page instead of being edited (Phase 7 extras). */
  trying: boolean;
  setTrying: (trying: boolean) => void;
  select: (id: string | null) => void;
  /** Select several layers; the last becomes primary. */
  selectMany: (ids: string[]) => void;
  /** Shift-click: add a layer to the selection, or remove it. */
  toggleSelected: (id: string) => void;
  /** Select exactly these keys; `elementId` becomes the selected element when given. */
  selectKeys: (elementId: string | null, keys: KeySelection[]) => void;
  selectKey: (elementId: string, key: KeySelection | null) => void;
  /** Add a key to the selection, or remove it if it's already there (Shift-click). */
  toggleKey: (elementId: string, key: KeySelection) => void;
  selectMarker: (id: string | null) => void;
  setClipboard: (clipboard: KeyClipboard | null) => void;
  setSnapping: (snapping: boolean) => void;
  setExportOpen: (open: boolean) => void;
  setLibraryOpen: (open: boolean) => void;
};

const sameKey = (a: KeySelection, b: KeySelection) => a.trackId === b.trackId && a.t === b.t;

export const useSessionStore = create<SessionState>((set) => ({
  selectedId: null,
  selectedIds: [],
  selectedKeys: [],
  selectedMarkerId: null,
  clipboard: null,
  snapping: true,
  exportOpen: false,
  libraryOpen: false,
  activeTimelineId: null,
  trying: false,
  setTrying: (trying) => set({ trying }),
  setActiveTimeline: (id) =>
    set({ activeTimelineId: id, selectedKeys: [], selectedMarkerId: null }),
  select: (id) =>
    set({ selectedId: id, selectedIds: id ? [id] : [], selectedKeys: [], selectedMarkerId: null }),
  selectMany: (ids) =>
    set({
      selectedId: ids.at(-1) ?? null,
      selectedIds: ids,
      selectedKeys: [],
      selectedMarkerId: null,
    }),
  toggleSelected: (id) =>
    set((state) => {
      const ids = state.selectedIds.includes(id)
        ? state.selectedIds.filter((selected) => selected !== id)
        : [...state.selectedIds, id];
      return {
        selectedId: ids.at(-1) ?? null,
        selectedIds: ids,
        selectedKeys: [],
        selectedMarkerId: null,
      };
    }),
  selectKeys: (elementId, keys) =>
    set((state) => ({
      selectedId: elementId ?? state.selectedId,
      selectedIds: elementId ? [elementId] : state.selectedIds,
      selectedKeys: keys,
      selectedMarkerId: null,
    })),
  selectKey: (elementId, key) =>
    set({
      selectedId: elementId,
      selectedIds: [elementId],
      selectedKeys: key ? [key] : [],
      selectedMarkerId: null,
    }),
  toggleKey: (elementId, key) =>
    set((state) => ({
      selectedId: elementId,
      selectedIds: [elementId],
      selectedMarkerId: null,
      selectedKeys: state.selectedKeys.some((selected) => sameKey(selected, key))
        ? state.selectedKeys.filter((selected) => !sameKey(selected, key))
        : [...state.selectedKeys, key],
    })),
  selectMarker: (id) => set({ selectedMarkerId: id, selectedKeys: [] }),
  setClipboard: (clipboard) => set({ clipboard }),
  setSnapping: (snapping) => set({ snapping }),
  setExportOpen: (open) => set({ exportOpen: open, ...(open && { libraryOpen: false }) }),
  setLibraryOpen: (open) => set({ libraryOpen: open, ...(open && { exportOpen: false }) }),
}));

export const isKeySelected = (keys: KeySelection[], key: KeySelection) =>
  keys.some((selected) => sameKey(selected, key));
