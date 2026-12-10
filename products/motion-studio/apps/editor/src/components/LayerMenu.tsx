import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  centreSelection,
  deleteSelectedLayers,
  duplicateSelectedLayers,
  groupSelection,
  moveLayersInto,
  reorderSelection,
  setLayerFlag,
  ungroupSelection,
} from "../state/actions";
import { useDocumentStore } from "../state/document-store";
import { useLayerMenu } from "../state/layer-menu";
import { useSessionStore } from "../state/session-store";

type Item =
  | { kind: "item"; label: string; keys?: string; run: () => void; danger?: boolean }
  | { kind: "rule" };

/**
 * The right-click menu for layers, on the canvas and in the layers panel: stacking order, centring
 * on the artboard, grouping, locking and hiding, duplicating and deleting, each acting on the
 * selection. Flat like the other panels (the One Lift Rule), keyboard-operable as a menu, and
 * closed by Esc or a click away.
 */
export function LayerMenu() {
  const { at, opener } = useLayerMenu();
  const project = useDocumentStore((state) => state.project);
  const selectedIds = useSessionStore((state) => state.selectedIds);
  const menu = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);

  const selected = (project?.elements ?? []).filter((e) => selectedIds.includes(e.id));
  const one = selected.length === 1 ? selected[0] : undefined;
  const canGroup =
    selected.length > 1 && selected.every((e) => e.parentId === selected[0]!.parentId);
  const canUngroup = selected.some((element) => element.type === "group");
  const allLocked = selected.length > 0 && selected.every((element) => element.locked);
  const allHidden = selected.length > 0 && selected.every((element) => element.hidden);
  // Moving between groups: into a group beside the selection, or out of the one it's in.
  const parentId = selected.every((e) => e.parentId === selected[0]?.parentId)
    ? selected[0]?.parentId
    : null;
  const parent = parentId ? project?.elements.find((e) => e.id === parentId) : undefined;
  const besideGroups =
    parentId === null
      ? []
      : (project?.elements ?? [])
          .filter(
            (e) => e.type === "group" && e.parentId === parentId && !selectedIds.includes(e.id),
          )
          // The topmost six keep the menu short; dragging in the Layers panel reaches any group.
          .slice(-6)
          .reverse();

  const items: Item[] = [
    { kind: "item", label: "Bring to front", keys: "⇧⌘]", run: () => reorderSelection("front") },
    { kind: "item", label: "Bring forward", keys: "⌘]", run: () => reorderSelection("forward") },
    { kind: "item", label: "Send backward", keys: "⌘[", run: () => reorderSelection("backward") },
    { kind: "item", label: "Send to back", keys: "⇧⌘[", run: () => reorderSelection("back") },
    ...(one
      ? ([
          { kind: "rule" },
          {
            kind: "item",
            label: one.parentId ? "Centre in its group" : "Centre on the artboard",
            run: centreSelection,
          },
        ] as Item[])
      : []),
    { kind: "rule" },
    ...(canGroup
      ? ([{ kind: "item", label: "Group", keys: "⌘G", run: groupSelection }] as Item[])
      : []),
    ...(canUngroup
      ? ([{ kind: "item", label: "Ungroup", keys: "⇧⌘G", run: ungroupSelection }] as Item[])
      : []),
    ...besideGroups.map((group): Item => ({
      kind: "item",
      label: `Move into “${group.name}”`,
      run: () => moveLayersInto(selectedIds, group.id),
    })),
    ...(parent
      ? ([
          {
            kind: "item",
            label: `Move out of “${parent.name}”`,
            run: () => moveLayersInto(selectedIds, parent.parentId),
          },
        ] as Item[])
      : []),
    {
      kind: "item",
      label: allLocked ? "Unlock" : "Lock",
      keys: "⇧⌘L",
      run: () => setLayerFlag(selectedIds, "locked", !allLocked),
    },
    {
      kind: "item",
      label: allHidden ? "Show" : "Hide",
      keys: "⇧⌘H",
      run: () => setLayerFlag(selectedIds, "hidden", !allHidden),
    },
    { kind: "rule" },
    { kind: "item", label: "Duplicate", keys: "⌘D", run: duplicateSelectedLayers },
    { kind: "item", label: "Delete", keys: "⌫", run: deleteSelectedLayers, danger: true },
  ];

  const close = (restore = true) => {
    useLayerMenu.setState({ at: null, opener: null });
    setPlace(null);
    if (restore) opener?.focus();
  };

  // Keep the menu inside the window, then focus its first item.
  useLayoutEffect(() => {
    if (!at || !menu.current) return;
    const { width, height } = menu.current.getBoundingClientRect();
    setPlace({
      left: Math.max(4, Math.min(at.x, window.innerWidth - width - 4)),
      top: Math.max(4, Math.min(at.y, window.innerHeight - height - 4)),
    });
    // A right-click focuses what it pressed once the click is done, so take focus a frame later.
    const frame = requestAnimationFrame(() =>
      menu.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus(),
    );
    return () => cancelAnimationFrame(frame);
  }, [at]);

  // A click anywhere else, or the window losing focus, closes it.
  useEffect(() => {
    if (!at) return;
    const away = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) close(false);
    };
    const blur = () => close(false);
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("blur", blur);
    };
  });

  if (!at || selected.length === 0) return null;

  const onKeyDown = (event: React.KeyboardEvent) => {
    const entries = [...menu.current!.querySelectorAll<HTMLElement>("[role='menuitem']")];
    const index = entries.indexOf(document.activeElement as HTMLElement);
    const go = (next: number) => entries[(next + entries.length) % entries.length]?.focus();
    if (event.key === "ArrowDown") go(index + 1);
    else if (event.key === "ArrowUp") go(index - 1);
    else if (event.key === "Home") go(0);
    else if (event.key === "End") go(entries.length - 1);
    else if (event.key === "Escape") close();
    else if (event.key === "Tab") close(false);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      ref={menu}
      role="menu"
      aria-label={one ? `${one.name} layer` : `${selected.length} layers`}
      onKeyDown={onKeyDown}
      onContextMenu={(event) => event.preventDefault()}
      className="fixed z-50 min-w-52 rounded-control border border-rule bg-raised py-1"
      style={place ?? { left: at.x, top: at.y, visibility: "hidden" }}
    >
      {items.map((item, index) =>
        item.kind === "rule" ? (
          <div key={index} role="separator" className="my-1 h-px bg-rule-faint" />
        ) : (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={() => {
              close();
              item.run();
            }}
            className={`flex h-7 w-full items-center gap-6 px-3 text-left text-label font-semibold text-ink outline-none hover:bg-row-hover focus-visible:bg-row-hover ${
              item.danger ? "hover:text-error focus-visible:text-error" : ""
            }`}
          >
            {item.label}
            {item.keys && (
              <span className="ml-auto font-mono font-normal text-ink-soft" aria-hidden>
                {item.keys}
              </span>
            )}
          </button>
        ),
      )}
    </div>
  );
}
