import { RecipeLibrary } from "./recipes/Library";
import type { MotionElement, Project } from "@motion-studio/core";
import { applyPreset, PRESETS, type PresetGroup } from "../lib/presets";
import { documentStore } from "../state/document-store";
import { useSaveStatus } from "../state/persistence";
import { usePlaybackStore } from "../state/playback-store";
import { useSessionStore } from "../state/session-store";
import { Section } from "./Section";

const GROUPS: PresetGroup[] = ["Enter", "Springs", "Emphasis", "Exit", "Interactions"];

const chip =
  "h-7 rounded-control border border-rule bg-raised px-2 text-label font-semibold text-ink transition-colors hover:bg-row-hover hover:text-accent";

/**
 * The preset library for the selected layer: entrances, emphasis and exits start at the playhead
 * in the timeline being edited; interactions make their own hover, click or in-view timeline.
 */
export function PresetList({ project, element }: { project: Project; element: MotionElement }) {
  const setActiveTimeline = useSessionStore((state) => state.setActiveTimeline);
  const selectKey = useSessionStore((state) => state.selectKey);

  const apply = (id: string) => {
    const preset = PRESETS.find((candidate) => candidate.id === id)!;
    const result = applyPreset(
      project,
      preset,
      element.id,
      usePlaybackStore.getState().time,
      useSessionStore.getState().activeTimelineId,
    );
    if ("error" in result) {
      useSaveStatus.setState({ message: result.error });
      return;
    }
    documentStore.getState().change(`Apply ${preset.label}`, result.recipe);
    if (preset.trigger) setActiveTimeline(result.timelineId);
    selectKey(element.id, result.firstKey);
  };

  return (
    <Section title="Presets">
      <RecipeLibrary project={project} />
      <div className="grid gap-3">
        {GROUPS.map((group) => {
          const presets = PRESETS.filter(
            (preset) => preset.group === group && preset.fits(element, project),
          );
          if (presets.length === 0) return null;
          return (
            <div key={group} role="group" aria-label={`${group} presets`}>
              <p className="mb-1.5 text-label text-ink-soft">
                {group === "Interactions" ? "Interactions · each makes its own timeline" : group}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.hint}
                    onClick={() => apply(preset.id)}
                    className={chip}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        <p className="text-label text-ink-soft">
          Entrances, emphasis and exits start at the playhead in the timeline you're editing.
        </p>
      </div>
    </Section>
  );
}
