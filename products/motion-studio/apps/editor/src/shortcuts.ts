import { isLocked } from "@motion-studio/core";
import { useEffect } from "react";
import { activeTimeline } from "./lib/project";
import { documentStore } from "./state/document-store";
import {
  deleteSelectedLayers,
  duplicateSelectedLayers,
  groupSelection,
  reorderSelection,
  toggleSelectionFlag,
  ungroupSelection,
} from "./state/actions";
import { addMarker, copyKeys, deleteKeyframes, deleteMarker, pasteKeys } from "./state/edits";
import { moveElements } from "./state/layout-edits";
import { saveToFile } from "./state/persistence";
import { playback, usePlaybackStore } from "./state/playback-store";
import { useSessionStore } from "./state/session-store";

/** Focused controls that already give these keys a meaning keep it. */
const OWNS_SPACE = "input, select, textarea, button, [role='slider'], [contenteditable='true']";
const TEXT_ENTRY = "input, select, textarea, [contenteditable='true']";

function deleteSelection() {
  const { selectedIds, selectedKeys, selectedMarkerId, selectKeys, selectMarker } =
    useSessionStore.getState();
  const { change } = documentStore.getState();
  if (selectedKeys.length > 0) {
    change(
      selectedKeys.length === 1 ? "Delete keyframe" : "Delete keyframes",
      deleteKeyframes(selectedKeys),
    );
    selectKeys(null, []);
  } else if (selectedMarkerId) {
    change("Delete marker", deleteMarker(selectedMarkerId));
    selectMarker(null);
  } else if (selectedIds.length > 0) {
    deleteSelectedLayers();
  }
}

let nudgeBurst = 0;
let lastNudge = 0;

/** Arrow keys nudge the selected layers 1 px (Shift: 10 px); a quick burst is one undo step. */
function nudge(dx: number, dy: number) {
  const project = documentStore.getState().project;
  // Locked layers stay put (schema v7).
  const selectedIds = useSessionStore
    .getState()
    .selectedIds.filter((id) => project && !isLocked(project, id));
  if (selectedIds.length === 0) return false;
  const now = Date.now();
  if (now - lastNudge > 800) nudgeBurst += 1;
  lastNudge = now;
  documentStore
    .getState()
    .change("Nudge", moveElements(selectedIds.map((id) => ({ id, dx, dy }))), {
      coalesceKey: `nudge-${nudgeBurst}`,
    });
  return true;
}

function copySelectedKeys(): boolean {
  const { selectedKeys, setClipboard } = useSessionStore.getState();
  const project = documentStore.getState().project;
  if (!project || selectedKeys.length === 0) return false;
  const clipboard = copyKeys(project, selectedKeys);
  if (clipboard) setClipboard(clipboard);
  return Boolean(clipboard);
}

/** Paste copied keys onto the selected layer, starting at the playhead. */
function pasteAtPlayhead(): boolean {
  const { clipboard, selectedId, selectKeys } = useSessionStore.getState();
  const project = documentStore.getState().project;
  if (!project || !clipboard || !selectedId) return false;
  const result = pasteKeys(
    project,
    selectedId,
    clipboard,
    usePlaybackStore.getState().time,
    useSessionStore.getState().activeTimelineId,
  );
  if (!result) return false;
  documentStore.getState().change("Paste keyframes", result.recipe);
  selectKeys(selectedId, result.pasted);
  return true;
}

export function addMarkerAtPlayhead() {
  const project = documentStore.getState().project;
  if (!project) return;
  const { id, recipe } = addMarker(
    project,
    usePlaybackStore.getState().time,
    activeTimeline(project, useSessionStore.getState().activeTimelineId)?.id,
  );
  documentStore.getState().change("Add marker", recipe);
  useSessionStore.getState().selectMarker(id);
}

/**
 * Editor-wide keys: Space plays; ⌘Z / ⇧⌘Z undo and redo; ⌘S saves; ⌘O opens; ⌘D duplicates;
 * ⌘C / ⌘V copy and paste keys; ⌘G / ⇧⌘G group and ungroup; ⌘] / ⌘[ change stacking order
 * (with Shift: to front or back); ⇧⌘L / ⇧⌘H lock and hide layers; arrows nudge layers that
 * aren't locked; M adds a marker; Delete removes the
 * selected keys, marker or layers; Esc clears the selection. Ctrl replaces ⌘ off macOS.
 */
export function useGlobalShortcuts(openFilePicker: () => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as Element | null;
      const typing = Boolean(target?.closest(TEXT_ENTRY));
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();

      if (mod && !event.altKey) {
        const actions: Record<string, (() => boolean | void) | undefined> = {
          // Inside a text field, the field's own undo, copy and paste apply.
          z: typing
            ? undefined
            : () =>
                event.shiftKey ? documentStore.getState().redo() : documentStore.getState().undo(),
          y: typing ? undefined : () => documentStore.getState().redo(),
          s: saveToFile,
          o: openFilePicker,
          d: typing ? undefined : duplicateSelectedLayers,
          g: typing ? undefined : () => (event.shiftKey ? ungroupSelection() : groupSelection()),
          "]": typing ? undefined : () => reorderSelection(event.shiftKey ? "front" : "forward"),
          "[": typing ? undefined : () => reorderSelection(event.shiftKey ? "back" : "backward"),
          "}": typing ? undefined : () => reorderSelection("front"),
          "{": typing ? undefined : () => reorderSelection("back"),
          l: typing || !event.shiftKey ? undefined : () => toggleSelectionFlag("locked"),
          h: typing || !event.shiftKey ? undefined : () => toggleSelectionFlag("hidden"),
          c: typing ? undefined : copySelectedKeys,
          v: typing ? undefined : pasteAtPlayhead,
        };
        const action = actions[key];
        if (action) {
          // Copy and paste only take the key when there were keys to copy or paste.
          if (action() === false) return;
          event.preventDefault();
        }
        return;
      }
      if (event.altKey || typing) return;

      if (event.code === "Space" && !target?.closest(OWNS_SPACE)) {
        event.preventDefault();
        playback.toggle();
      } else if (key === "delete" || key === "backspace") {
        event.preventDefault();
        deleteSelection();
      } else if (
        key.startsWith("arrow") &&
        !target?.closest("[role='slider'], select, [role='button'][aria-label^='Control point']")
      ) {
        const step = event.shiftKey ? 10 : 1;
        const moves: Record<string, [number, number]> = {
          arrowleft: [-step, 0],
          arrowright: [step, 0],
          arrowup: [0, -step],
          arrowdown: [0, step],
        };
        const move = moves[key];
        if (move && nudge(move[0], move[1])) event.preventDefault();
      } else if (key === "m") {
        event.preventDefault();
        addMarkerAtPlayhead();
      } else if (key === "escape") {
        const { selectedKeys, selectedMarkerId, selectKeys, selectMarker, select } =
          useSessionStore.getState();
        if (selectedKeys.length > 0) selectKeys(null, []);
        else if (selectedMarkerId) selectMarker(null);
        else select(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openFilePicker]);
}
