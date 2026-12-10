import type { MotionElement } from "@motion-studio/core";
import {
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  Copy,
  Group,
  Trash2,
} from "lucide-react";
import {
  alignSelection,
  deleteSelectedLayers,
  distributeSelection,
  duplicateSelectedLayers,
  groupSelection,
} from "../state/actions";
import { ALIGN, alignButton } from "../lib/align-options";
import { Section } from "./Section";

const buttonBase =
  "h-8 rounded-control border border-rule bg-raised text-ink transition-colors hover:bg-row-hover disabled:cursor-not-allowed disabled:text-ink-soft/50 disabled:hover:bg-raised";
const toolButton = alignButton;
const wideButton = `${buttonBase} flex items-center justify-center gap-1.5 px-2 text-label font-semibold`;

/** Several layers selected: line them up, space them out, group or remove them. */
export function MultiLayerFields({ elements }: { elements: MotionElement[] }) {
  const sameParent = elements.every((e) => e.parentId === elements[0]?.parentId);
  return (
    <>
      <Section title="Align">
        {!sameParent && (
          <p className="mb-3 text-label text-ink-soft">
            These layers sit in different groups, so their positions don't compare. Select layers
            from one group to line them up.
          </p>
        )}
        <div className="grid grid-cols-6 gap-1" role="group" aria-label="Align">
          {ALIGN.map(({ edge, label, Icon }) => (
            <button
              key={edge}
              type="button"
              disabled={!sameParent}
              onClick={() => alignSelection(edge)}
              aria-label={label}
              title={label}
              className={toolButton}
            >
              <Icon size={15} strokeWidth={1.75} aria-hidden />
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1" role="group" aria-label="Distribute">
          <button
            type="button"
            disabled={!sameParent || elements.length < 3}
            onClick={() => distributeSelection("horizontal")}
            title={elements.length < 3 ? "Select three or more layers" : "Equal gaps across"}
            className={wideButton}
          >
            <AlignHorizontalDistributeCenter size={15} strokeWidth={1.75} aria-hidden />
            Space across
          </button>
          <button
            type="button"
            disabled={!sameParent || elements.length < 3}
            onClick={() => distributeSelection("vertical")}
            title={elements.length < 3 ? "Select three or more layers" : "Equal gaps down"}
            className={wideButton}
          >
            <AlignVerticalDistributeCenter size={15} strokeWidth={1.75} aria-hidden />
            Space down
          </button>
        </div>
      </Section>
      <Section title="Arrange">
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            disabled={!sameParent}
            onClick={groupSelection}
            aria-keyshortcuts="Meta+G"
            title="Group (⌘G)"
            className={wideButton}
          >
            <Group size={14} strokeWidth={1.75} aria-hidden />
            Group
          </button>
          <button
            type="button"
            onClick={duplicateSelectedLayers}
            aria-keyshortcuts="Meta+D"
            title="Duplicate (⌘D)"
            className={wideButton}
          >
            <Copy size={14} strokeWidth={1.75} aria-hidden />
            Duplicate
          </button>
          <button
            type="button"
            onClick={deleteSelectedLayers}
            aria-keyshortcuts="Delete"
            title="Delete (Delete)"
            className={`${wideButton} hover:text-error`}
          >
            <Trash2 size={14} strokeWidth={1.75} aria-hidden />
            Delete
          </button>
        </div>
        <p className="mt-3 text-label text-ink-soft">
          Drag any selected layer on the canvas to move them all. Shift-click to add or remove one.
        </p>
      </Section>
    </>
  );
}
