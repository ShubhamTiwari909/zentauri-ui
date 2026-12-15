import { get, update } from "idb-keyval";
import { loadProject, type Project } from "@motion-studio/core";
import { documentStore } from "./document-store";
import { flushAutosave, useSaveStatus } from "./persistence";

const KEY = "motion-studio:checkpoints:v1";
export type Checkpoint = { name: string; project: Project; created: number };
export async function listCheckpoints(): Promise<Checkpoint[]> {
  return (await get<Checkpoint[]>(KEY)) ?? [];
}
/** Keep the newest ten, bounded by total encoded size. A failed write retains the old list. */
export async function checkpoint(name: string, project: Project) {
  const item = { name: name.trim(), project, created: Date.now() };
  if (!item.name) throw new Error("Name the checkpoint.");
  await update<Checkpoint[]>(KEY, (previous = []) => {
    const items = [item, ...previous].slice(0, 10);
    let budget = 16 * 1024 * 1024;
    for (const [i, entry] of items.entries()) {
      budget -= new Blob([JSON.stringify(entry)]).size;
      if (budget < 0) {
        if (i === 0) throw new Error("This project exceeds the checkpoint limit.");
        return items.slice(0, i);
      }
    }
    return items;
  });
  return listCheckpoints();
}

export async function restoreCopy(item: Checkpoint) {
  const load = loadProject(item.project);
  if (!load.ok) throw load.error;
  await flushAutosave();
  if (useSaveStatus.getState().state === "error")
    throw new Error("Save the current project before opening a copy.");
  documentStore.getState().open(item.name + "-copy", load, "new");
}
