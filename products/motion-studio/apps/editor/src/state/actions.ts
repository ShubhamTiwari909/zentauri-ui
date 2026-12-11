import { documentStore } from "./document-store";
import { deleteElements, duplicateElement } from "./edits";
import {
  align,
  distribute,
  groupElements,
  moveIntoGroup,
  reorder,
  ungroup,
  type Align,
  type OrderMove,
} from "./layout-edits";
import { useSaveStatus } from "./persistence";
import { useSessionStore } from "./session-store";

/**
 * Actions on the selected layers, shared by the layers panel, the inspector and the keyboard.
 * Each is one undo step and keeps the selection sensible afterwards.
 */
const selection = () => useSessionStore.getState().selectedIds;
const change = (...args: Parameters<ReturnType<typeof documentStore.getState>["change"]>) =>
  documentStore.getState().change(...args);

export function groupSelection() {
  const project = documentStore.getState().project;
  if (!project) return;
  const result = groupElements(project, selection());
  if ("error" in result) {
    useSaveStatus.setState({ message: result.error });
    return;
  }
  change("Group layers", result.recipe);
  useSessionStore.getState().select(result.id);
}

/**
 * Move layers into a group, or out to the artboard (`groupId` undefined), as one undo step. The
 * moved layers stay selected. A move the project can't take says why in the status bar.
 */
export function moveLayersInto(ids: string[], groupId: string | undefined) {
  const project = documentStore.getState().project;
  if (!project || ids.length === 0) return;
  const result = moveIntoGroup(project, ids, groupId);
  if ("error" in result) {
    useSaveStatus.setState({ message: result.error });
    return;
  }
  const name = groupId && project.elements.find((element) => element.id === groupId)?.name;
  change(name ? `Move into ${name}` : "Move out of group", result.recipe);
  useSessionStore.getState().selectMany(ids);
}

export function ungroupSelection() {
  const project = documentStore.getState().project;
  const groups = selection().filter(
    (id) => project?.elements.find((element) => element.id === id)?.type === "group",
  );
  if (!project || groups.length === 0) return;
  const children = project.elements
    .filter((element) => element.parentId && groups.includes(element.parentId))
    .map((element) => element.id);
  change("Ungroup", (draft) => groups.forEach((id) => ungroup(id)(draft)));
  useSessionStore.getState().selectMany(children);
}

/**
 * Lock or unlock, hide or show layers (schema v7), as one undo step. A locked layer stays put on
 * the canvas while you work on what's in front of it; a hidden one isn't drawn or exported.
 */
export function setLayerFlag(ids: string[], flag: "locked" | "hidden", on: boolean) {
  if (ids.length === 0) return;
  const verb = flag === "locked" ? (on ? "Lock" : "Unlock") : on ? "Hide" : "Show";
  change(`${verb} ${ids.length === 1 ? "layer" : "layers"}`, (draft) => {
    for (const element of draft.elements) {
      if (!ids.includes(element.id)) continue;
      if (on) element[flag] = true;
      else delete element[flag];
    }
  });
}

/** Lock (or hide) the selection; when all of it already is, unlock (or show) it. */
export function toggleSelectionFlag(flag: "locked" | "hidden") {
  const project = documentStore.getState().project;
  const ids = selection();
  if (!project || ids.length === 0) return false;
  const all = ids.every((id) => project.elements.find((element) => element.id === id)?.[flag]);
  setLayerFlag(ids, flag, !all);
}

export function reorderSelection(move: OrderMove) {
  if (selection().length === 0) return;
  change("Change stacking order", reorder(selection(), move));
}

export function alignSelection(edge: Align) {
  if (selection().length === 0) return;
  change("Align", align(selection(), edge));
}

/** Centre one layer on the artboard, or in its group, on both axes: one undo step. */
export function centreSelection() {
  const ids = selection();
  if (ids.length !== 1) return;
  change("Centre", (draft) => {
    align(ids, "hcenter")(draft);
    align(ids, "vcenter")(draft);
  });
}

export function distributeSelection(axis: "horizontal" | "vertical") {
  if (selection().length < 3) return;
  change("Distribute", distribute(selection(), axis));
}

export function deleteSelectedLayers() {
  if (selection().length === 0) return;
  change(selection().length === 1 ? "Delete layer" : "Delete layers", deleteElements(selection()));
  useSessionStore.getState().select(null);
}

export function duplicateSelectedLayers() {
  const created: string[] = [];
  change("Duplicate", (draft) => {
    for (const id of selection()) {
      const result = duplicateElement(draft, id);
      if (!result) continue;
      result.recipe(draft);
      created.push(result.id);
    }
  });
  if (created.length > 0) useSessionStore.getState().selectMany(created);
}

/** Do the selected layers share a parent, so frames compare? (Alignment and grouping need it.) */
export function selectionSharesParent(): boolean {
  const project = documentStore.getState().project;
  const elements = project?.elements.filter((element) => selection().includes(element.id)) ?? [];
  return elements.length > 0 && elements.every((e) => e.parentId === elements[0]!.parentId);
}
