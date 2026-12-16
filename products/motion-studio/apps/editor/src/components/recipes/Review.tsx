import {
  expandRecipe,
  resolveParameters,
  RecipeSchema,
  EaseSchema,
  timelineDuration,
  type RecipeInput,
  type Recipe,
  type Project,
  type TokenPack,
} from "@motion-studio/core";
import { metadata, recipeExample, RECIPES } from "@motion-studio/fixtures";
import { analyzeExport, EXPORT_TARGETS, targetId } from "@motion-studio/exporters";
import { useMemo, useState } from "react";
import { loadExportOptions } from "../../lib/export-options";
import { documentStore } from "../../state/document-store";
import { useSessionStore } from "../../state/session-store";
import { PreviewFrame } from "../TryCanvas";

export const control =
  "block w-full min-w-0 rounded-control border border-rule bg-raised py-1.5 ps-2 pe-7 text-ink focus-visible:outline-2 focus-visible:outline-accent";
export const action =
  "rounded-control border border-rule bg-raised px-3 py-1.5 text-label font-semibold hover:bg-row-hover focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50";
type Props = {
  target: string;
  project: Project;
  recipe: Recipe;
  ids: string[];
  setIds: (ids: string[]) => void;
  pack: TokenPack;
  close: () => void;
  saveCapture: ((entry: Recipe) => void) | undefined;
};
const labels = {
  durationMs: "Duration (ms)",
  eachMs: "Spacing (ms)",
  distancePx: "Distance (px)",
  ease: "Easing",
};
export function Review({ target, project, recipe, ids, setIds, pack, close, saveCapture }: Props) {
  const [params, setParams] = useState<NonNullable<RecipeInput["params"]>>({});
  const [conflicts, setConflicts] = useState<NonNullable<RecipeInput["conflicts"]>>({});
  const [progress, scrub] = useState(() =>
    matchMedia("(prefers-reduced-motion: reduce)").matches
      ? metadata(recipe).reducedPose === "end"
        ? 1
        : 0
      : 0.5,
  );
  const info = metadata(recipe);
  const [before, compare] = useState(false);
  const [defaults] = useState(loadExportOptions);
  const options = EXPORT_TARGETS.find((t) => targetId(t) === target) ?? defaults;
  const slot = recipe.slots[0];
  const base = useMemo(
    () => expandRecipe(project, recipe, { bindings: { [slot.name]: ids }, params, pack }),
    [project, recipe, slot, ids, params, pack],
  );
  const result = useMemo(
    () =>
      base.ok || !Object.keys(conflicts).length
        ? base
        : expandRecipe(project, recipe, {
            bindings: { [slot.name]: ids },
            params,
            pack,
            conflicts,
          }),
    [base, project, recipe, slot, ids, params, pack, conflicts],
  );
  const report = useMemo(
    () => (result.ok ? analyzeExport(result.project, options) : null),
    [result, options],
  );
  const preview = useMemo(() => {
    if (result.ok || !RECIPES.includes(recipe)) return result;
    const { project: sample, bindings } = recipeExample(recipe);
    return expandRecipe(sample, recipe, { bindings, params, pack });
  }, [recipe, params, pack, result]);
  const duration = preview.ok
    ? timelineDuration(preview.project.timelines.at(-1)!, preview.project)
    : 0;
  const [captureError, setCaptureError] = useState("");
  function capture() {
    try {
      const parameters = resolveParameters(recipe, {
        bindings: { [slot.name]: ids },
        params,
        pack,
      });
      const tracks = recipe.tracks.map((track) => ({
        ...track,
        keys: track.keys.map((key) => ({
          ...key,
          t: Math.round((key.t * parameters.durationMs) / recipe.parameters.durationMs),
        })),
      }));
      saveCapture?.(RecipeSchema.parse({ ...recipe, parameters, tracks }));
    } catch (e) {
      setCaptureError(String(e));
    }
  }
  function apply() {
    const doc = documentStore.getState();
    if (!result.ok || doc.project !== project) return;
    const checked = expandRecipe(doc.project, recipe, {
      bindings: { [slot.name]: ids },
      params,
      pack,
      conflicts,
    });
    if (!checked.ok) return;
    doc.change("Apply " + recipe.name, (draft) => {
      draft.timelines = checked.project.timelines;
    });
    useSessionStore.getState().setActiveTimeline(result.timelineId);
    close();
  }
  return (
    <section className="grid min-w-0 content-start gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="wrap-anywhere text-lg font-semibold">{recipe.name}</h3>
        <button aria-pressed={before} className={action} onClick={() => compare(!before)}>
          {before ? "Show preview" : "Show original"}
        </button>
      </div>
      <p className="wrap-anywhere text-ink-soft">{recipe.description}</p>
      <p className="text-label">
        {info.family} · {recipe.trigger} · {recipe.tracks.map((t) => t.property).join(", ")} ·
        Reduced motion at {info.reducedPose}. {info.performance}
      </p>
      {!result.ok && preview.ok && !before && (
        <strong>Example layers · bind your selection to apply</strong>
      )}
      <div className="h-48 overflow-hidden rounded-control border border-rule">
        <PreviewFrame
          project={before || !preview.ok ? project : preview.project}
          active={preview.ok ? preview.timelineId : ""}
          time={progress * duration}
        />
      </div>
      <div className="flex items-center gap-3">
        <input
          type="range"
          className="min-w-0 flex-1"
          min={0}
          max={1}
          step={0.01}
          value={progress}
          aria-label="Recipe playhead"
          onChange={(e) => scrub(Number(e.target.value))}
        />
        <output>
          {Math.round(progress * duration)} / {duration} ms
        </output>
      </div>
      <details>
        <summary className="cursor-pointer wrap-anywhere font-semibold">
          Bind {slot.name} ·{" "}
          {ids.map((id) => project.elements.find((e) => e.id === id)?.name).join(", ") ||
            "Choose layers"}
        </summary>
        <p>
          Choose {slot.count === "one" ? "one layer" : "layers in playback order"} ·{" "}
          {slot.kinds.join(", ")}
        </p>
        <div className="grid max-h-32 overflow-auto p-1">
          {project.elements.map((el) => (
            <label key={el.id} className="flex gap-2">
              <input
                type="checkbox"
                checked={ids.includes(el.id)}
                onChange={(e) => {
                  setConflicts({});
                  setIds(
                    e.target.checked
                      ? slot.count === "one"
                        ? [el.id]
                        : [...ids, el.id]
                      : ids.filter((id) => id !== el.id),
                  );
                }}
              />
              {el.name}
            </label>
          ))}
        </div>
      </details>
      <div className="grid gap-3 md:grid-cols-2">
        {(Object.keys(recipe.parameters) as (keyof typeof labels)[]).map((key) => {
          const value = params[key] ?? recipe.parameters[key]!;
          const ref = typeof value === "object" && "token" in value ? value.token : "";
          const tokens = Object.entries(pack.tokens).filter(
            ([, t]) => t.unit === (key === "ease" ? "ease" : key === "distancePx" ? "px" : "ms"),
          );
          return (
            <div key={key} className="min-w-0">
              <label>
                {labels[key]}
                {key === "ease" ? (
                  <select
                    className={control}
                    disabled={!!ref}
                    value={typeof value === "string" ? value : ""}
                    onChange={(e) =>
                      setParams({ ...params, ease: EaseSchema.parse(e.target.value) })
                    }
                  >
                    <option value="" disabled>
                      Custom easing
                    </option>
                    {["linear", "easeIn", "easeOut", "easeInOut"].map((e) => (
                      <option key={e}>{e}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    min={key === "distancePx" ? 0 : 1}
                    className={control}
                    disabled={!!ref}
                    value={ref ? Number(pack.tokens[ref]!.value) : Number(value)}
                    onChange={(e) => setParams({ ...params, [key]: Number(e.target.value) })}
                  />
                )}
              </label>
              <select
                aria-label={labels[key] + " token"}
                className={control + " mt-1 text-label"}
                value={ref}
                onChange={(e) =>
                  setParams({
                    ...params,
                    [key]: e.target.value ? { token: e.target.value } : recipe.parameters[key],
                  })
                }
              >
                <option value="">Literal</option>
                {tokens.map(([name, t]) => (
                  <option value={name} key={name}>
                    {name} · {JSON.stringify(t.value)}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
      {!base.ok &&
        base.issues
          .filter((i) => i.code === "RECIPE_CONFLICT")
          .map((i) => (
            <label key={i.path}>
              {i.message}
              <select
                className={control}
                value={conflicts[i.path] ?? ""}
                onChange={(e) =>
                  setConflicts({ ...conflicts, [i.path]: e.target.value as "skip" | "replace" })
                }
              >
                <option value="" disabled>
                  Choose how to handle this track
                </option>
                <option value="skip">Skip</option>
                <option value="replace">Replace</option>
              </select>
            </label>
          ))}
      {!result.ok && (
        <p role="alert">
          {result.issues[0]?.code === "RECIPE_CONFLICT"
            ? "Review occupied tracks to continue."
            : result.issues[0]?.message}
        </p>
      )}
      {result.ok && (
        <details>
          <summary className="cursor-pointer">
            {result.changes.length} track changes · {report?.targetId} · {report?.decision}
          </summary>
          {result.changes.map((change) => (
            <p key={change.path} className="wrap-anywhere">
              {change.before ? "Remove" : "Add"} {change.trackId}
            </p>
          ))}
          {report?.issues.map((issue, i) => (
            <p key={i}>{issue.message}</p>
          ))}
        </details>
      )}
      {saveCapture && (
        <button className={action} onClick={capture}>
          Save local recipe
        </button>
      )}
      {captureError && <p role="alert">{captureError}</p>}
      <button disabled={!result.ok} className={action + " text-accent"} onClick={apply}>
        Apply recipe
      </button>
    </section>
  );
}
