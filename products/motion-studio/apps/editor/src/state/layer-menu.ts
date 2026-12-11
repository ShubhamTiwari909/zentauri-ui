import type { KeyboardEvent } from "react";
import { create } from "zustand";

/** Where the layer menu is open, and what to focus when it closes. */
export const useLayerMenu = create<{
  at: { x: number; y: number } | null;
  opener: HTMLElement | null;
}>(() => ({ at: null, opener: null }));

/** Open the menu for the selected layers at a point in the window. */
export function openLayerMenu(x: number, y: number, opener: HTMLElement | null) {
  useLayerMenu.setState({ at: { x, y }, opener });
}

/** Open it from the keyboard (the context-menu key, or Shift+F10), under the focused element. */
export function isMenuKey(event: KeyboardEvent) {
  return event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey);
}
