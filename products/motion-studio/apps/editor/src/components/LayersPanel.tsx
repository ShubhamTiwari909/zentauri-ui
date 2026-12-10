import { childrenOf, isHidden, type MotionElement, type Project } from "@motion-studio/core";
import {
  ArrowDown,
  ArrowUp,
  BringToFront,
  Eye,
  EyeOff,
  Group,
  Lock,
  LockOpen,
  SendToBack,
  Ungroup,
} from "lucide-react";
import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { tracksFor } from "../lib/project";
import {
  groupSelection,
  moveLayersInto,
  reorderSelection,
  setLayerFlag,
  ungroupSelection,
} from "../state/actions";
import { documentStore } from "../state/document-store";
import { readSvg } from "../lib/svg-import";
import { addElement, addImageElement, addSvgElements, type NewElementType } from "../state/edits";
import { moveToIndex } from "../state/layout-edits";
import { useSaveStatus } from "../state/persistence";
import { useSessionStore } from "../state/session-store";
import { ElementIcon } from "./ElementIcon";
import { isMenuKey, openLayerMenu } from "../state/layer-menu";

const ADDABLE: { type: NewElementType; label: string }[] = [
  { type: "text", label: "Text" },
  { type: "rect", label: "Rectangle" },
  { type: "ellipse", label: "Ellipse" },
];

const toolButton =
  "grid size-7 place-items-center rounded-control text-ink transition-colors hover:bg-row-hover disabled:cursor-not-allowed disabled:text-ink-soft/50 disabled:hover:bg-transparent";

/**
 * A row's lock or eye (schema v7). It shows while the row is hovered or focused, and stays shown
 * while it's on, so a locked or hidden layer can be seen at a glance.
 */
function RowToggle({
  on,
  label,
  onToggle,
  children,
}: {
  on: boolean;
  label: string;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={onToggle}
      className={`grid size-6 shrink-0 place-items-center rounded-control transition-opacity hover:bg-row-hover focus-visible:opacity-100 ${
        on
          ? "opacity-100"
          : "opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100"
      }`}
    >
      {children}
    </button>
  );
}

/** Rows top of the stack first, as people read a layer list, each group followed by its contents. */
function rows(project: Project, parentId: string | undefined, depth: number) {
  const out: { element: MotionElement; depth: number }[] = [];
  for (const element of [...childrenOf(project, parentId)].reverse()) {
    out.push({ element, depth });
    if (element.type === "group") out.push(...rows(project, element.id, depth + 1));
  }
  return out;
}

export function LayersPanel({ project }: { project: Project }) {
  const selectedIds = useSessionStore((state) => state.selectedIds);
  const select = useSessionStore((state) => state.select);
  const toggleSelected = useSessionStore((state) => state.toggleSelected);
  const imageInput = useRef<HTMLInputElement>(null);
  const svgInput = useRef<HTMLInputElement>(null);
  // Where a dragged layer would land: above a sibling's row, or into a group's row.
  const [dropTarget, setDropTarget] = useState<{ id: string; into: boolean } | null>(null);
  const dragging = useRef<string | null>(null);
  const list = rows(project, undefined, 0);
  const selected = project.elements.filter((element) => selectedIds.includes(element.id));
  const canGroup =
    selected.length > 1 && selected.every((e) => e.parentId === selected[0]!.parentId);
  const canUngroup = selected.some((element) => element.type === "group");

  /** Read a picture into a data URL and its natural size, then add it as a layer. */
  const addImage = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      useSaveStatus.setState({ message: `${file.name} isn't an image.` });
      return;
    }
    const src = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    const size = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new Error("unreadable"));
      image.src = src;
    }).catch(() => null);
    if (!size) {
      useSaveStatus.setState({ message: `${file.name} couldn't be read as an image.` });
      return;
    }
    const alt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
    const { id, recipe } = addImageElement(project, { src, alt, ...size });
    documentStore.getState().change("Add image", recipe);
    select(id);
  };

  /** Read an SVG file into path layers: one path, or a group of them. */
  const addSvg = async (file: File) => {
    let svg: ReturnType<typeof readSvg>;
    try {
      svg = readSvg(await file.text());
    } catch (error) {
      useSaveStatus.setState({ message: `${file.name} ${(error as Error).message}.` });
      return;
    }
    const name = file.name.replace(/\.svg$/i, "").replace(/[-_]+/g, " ") || "SVG";
    const { id, recipe } = addSvgElements(project, { name, ...svg });
    documentStore.getState().change("Add SVG", recipe);
    select(id);
    if (svg.transformed > 0) {
      useSaveStatus.setState({
        message: `${svg.transformed} of ${svg.shapes.length} shapes had a transform, which wasn't applied.`,
      });
    }
  };

  const add = (type: NewElementType, label: string) => {
    const { id, recipe } = addElement(project, type);
    documentStore.getState().change(`Add ${label.toLowerCase()}`, recipe);
    select(id);
  };

  /**
   * Where a drag over a row would land. The middle of a group's row moves the layer into that
   * group; elsewhere on a sibling's row, it takes that sibling's place in the stack.
   */
  const landing = (event: DragEvent, target: MotionElement) => {
    const moved = project.elements.find((e) => e.id === dragging.current);
    if (!moved || moved.id === target.id) return null;
    const box = event.currentTarget.getBoundingClientRect();
    const middle = Math.abs(event.clientY - (box.top + box.height / 2)) < box.height / 4;
    if (target.type === "group" && middle && moved.parentId !== target.id)
      return { id: target.id, into: true };
    return moved.parentId === target.parentId ? { id: target.id, into: false } : null;
  };

  /** Drop a layer onto a row: into a group, or into a sibling's place in the stack. */
  const onDrop = (event: DragEvent, target: MotionElement) => {
    event.preventDefault();
    const where = landing(event, target);
    setDropTarget(null);
    const id = dragging.current;
    dragging.current = null;
    const moved = project.elements.find((element) => element.id === id);
    if (!moved || !where) return;
    if (where.into) {
      // A dragged layer that's part of the selection takes the selection with it.
      const ids = selectedIds.includes(moved.id) ? selectedIds : [moved.id];
      moveLayersInto(ids, target.id);
      return;
    }
    const siblings = childrenOf(project, target.parentId).map((element) => element.id);
    documentStore
      .getState()
      .change("Change stacking order", moveToIndex(moved.id, siblings.indexOf(target.id)));
  };

  return (
    <nav
      aria-labelledby="layers-heading"
      className="flex min-h-0 flex-col border-r border-rule bg-surface"
    >
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-rule pr-2 pl-4">
        <h2 id="layers-heading" className="label-caps">
          Layers <span className="ml-1 font-mono tracking-normal">{project.elements.length}</span>
        </h2>
        <div className="flex items-center" role="group" aria-label="Add a layer">
          {ADDABLE.map(({ type, label }) => (
            <button
              key={type}
              type="button"
              onClick={() => add(type, label)}
              aria-label={`Add ${label.toLowerCase()}`}
              title={`Add ${label.toLowerCase()}`}
              className={toolButton}
            >
              <ElementIcon type={type} />
            </button>
          ))}
          <button
            type="button"
            onClick={() => imageInput.current?.click()}
            aria-label="Add image"
            title="Add image"
            className={toolButton}
          >
            <ElementIcon type="image" />
          </button>
          <button
            type="button"
            onClick={() => svgInput.current?.click()}
            aria-label="Add SVG"
            title="Add an SVG: its shapes become paths you can draw on"
            className={toolButton}
          >
            <ElementIcon type="path" />
          </button>
          <input
            ref={svgInput}
            type="file"
            accept=".svg,image/svg+xml"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void addSvg(file);
              event.target.value = "";
            }}
          />
          <input
            ref={imageInput}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void addImage(file);
              event.target.value = "";
            }}
          />
        </div>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto p-2">
        {list.map(({ element, depth }) => {
          const trackCount = tracksFor(project, element.id).length;
          const isSelected = selectedIds.includes(element.id);
          const hidden = isHidden(project, element.id);
          return (
            <li
              key={element.id}
              className={`group/row flex items-center gap-0.5 rounded-control pr-1 transition-colors ${
                isSelected
                  ? "text-accent ring-1 ring-accent ring-inset"
                  : "text-ink hover:bg-row-hover"
              }`}
            >
              <button
                type="button"
                draggable
                aria-pressed={isSelected}
                onClick={(event) =>
                  event.shiftKey || event.metaKey || event.ctrlKey
                    ? toggleSelected(element.id)
                    : select(element.id)
                }
                onContextMenu={(event) => {
                  event.preventDefault();
                  if (!isSelected) select(element.id);
                  openLayerMenu(event.clientX, event.clientY, event.currentTarget);
                }}
                onKeyDown={(event) => {
                  if (!isMenuKey(event)) return;
                  event.preventDefault();
                  if (!isSelected) select(element.id);
                  const box = event.currentTarget.getBoundingClientRect();
                  openLayerMenu(box.left + 24, box.bottom, event.currentTarget);
                }}
                onDragStart={(event) => {
                  dragging.current = element.id;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", element.id);
                }}
                onDragOver={(event) => {
                  const where = landing(event, element);
                  if (!where) return;
                  event.preventDefault();
                  setDropTarget(where);
                }}
                onDragLeave={() =>
                  setDropTarget((current) => (current?.id === element.id ? null : current))
                }
                onDrop={(event) => onDrop(event, element)}
                onDragEnd={() => setDropTarget(null)}
                style={{ paddingLeft: 8 + depth * 16 }}
                className={`flex h-8 min-w-0 flex-1 items-center gap-2 rounded-control pr-1 text-left ${
                  hidden && !isSelected ? "text-ink-soft" : ""
                } ${
                  dropTarget?.id !== element.id
                    ? ""
                    : dropTarget.into
                      ? "bg-accent/15 ring-1 ring-accent ring-inset"
                      : "relative before:absolute before:inset-x-1 before:top-0 before:h-0.5 before:bg-accent"
                }`}
              >
                <ElementIcon type={element.type} />
                <span
                  className={`truncate ${element.type === "group" ? "font-semibold" : "font-medium"}`}
                >
                  {element.name}
                </span>
                <span
                  className={`ml-auto shrink-0 font-mono text-label whitespace-nowrap ${isSelected ? "text-accent" : "text-ink-soft"}`}
                >
                  {element.type === "group"
                    ? `${childrenOf(project, element.id).length} inside`
                    : trackCount > 0
                      ? `${trackCount} ${trackCount === 1 ? "track" : "tracks"}`
                      : "static"}
                </span>
              </button>
              <RowToggle
                on={Boolean(element.locked)}
                label={`Lock ${element.name}`}
                onToggle={() => setLayerFlag([element.id], "locked", !element.locked)}
              >
                {element.locked ? (
                  <Lock size={13} strokeWidth={1.75} aria-hidden />
                ) : (
                  <LockOpen size={13} strokeWidth={1.75} aria-hidden />
                )}
              </RowToggle>
              <RowToggle
                on={Boolean(element.hidden)}
                label={`Hide ${element.name}`}
                onToggle={() => setLayerFlag([element.id], "hidden", !element.hidden)}
              >
                {element.hidden ? (
                  <EyeOff size={13} strokeWidth={1.75} aria-hidden />
                ) : (
                  <Eye size={13} strokeWidth={1.75} aria-hidden />
                )}
              </RowToggle>
            </li>
          );
        })}
      </ul>

      <div
        className="flex shrink-0 items-center gap-1 border-t border-rule px-2 py-1.5"
        role="group"
        aria-label="Arrange"
      >
        <button
          type="button"
          disabled={!canGroup}
          onClick={groupSelection}
          aria-label="Group"
          aria-keyshortcuts="Meta+G"
          title="Group (⌘G)"
          className={toolButton}
        >
          <Group size={14} strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          disabled={!canUngroup}
          onClick={ungroupSelection}
          aria-label="Ungroup"
          aria-keyshortcuts="Meta+Shift+G"
          title="Ungroup (⇧⌘G)"
          className={toolButton}
        >
          <Ungroup size={14} strokeWidth={1.75} aria-hidden />
        </button>
        <span className="mx-1 h-4 w-px bg-rule" aria-hidden />
        <button
          type="button"
          disabled={selected.length === 0}
          onClick={() => reorderSelection("front")}
          aria-label="Bring to front"
          aria-keyshortcuts="Meta+Shift+]"
          title="Bring to front (⇧⌘])"
          className={toolButton}
        >
          <BringToFront size={14} strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          disabled={selected.length === 0}
          onClick={() => reorderSelection("forward")}
          aria-label="Bring forward"
          aria-keyshortcuts="Meta+]"
          title="Bring forward (⌘])"
          className={toolButton}
        >
          <ArrowUp size={14} strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          disabled={selected.length === 0}
          onClick={() => reorderSelection("backward")}
          aria-label="Send backward"
          aria-keyshortcuts="Meta+["
          title="Send backward (⌘[)"
          className={toolButton}
        >
          <ArrowDown size={14} strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          disabled={selected.length === 0}
          onClick={() => reorderSelection("back")}
          aria-label="Send to back"
          aria-keyshortcuts="Meta+Shift+["
          title="Send to back (⇧⌘[)"
          className={toolButton}
        >
          <SendToBack size={14} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
    </nav>
  );
}
