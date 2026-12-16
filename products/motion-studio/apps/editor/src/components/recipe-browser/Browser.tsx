import { useState } from "react";
import { searchRecipes, type Project, type Recipe } from "@motion-studio/core";
import { recipeInspector, metadata } from "@motion-studio/fixtures";
import { analyzeExport, EXPORT_TARGETS, targetId } from "@motion-studio/exporters";
import { keyOf } from "../../state/recipe-library";
import { control } from "../recipes/Review";
const inspect = recipeInspector(EXPORT_TARGETS, analyzeExport);
export function Browser({
  recipes,
  project,
  ids,
  recipe,
  select,
  query,
  setQuery,
  target,
  setTarget,
}: {
  recipes: Recipe[];
  project: Project;
  ids: string[];
  recipe: Recipe;
  select: (r: Recipe) => void;
  target: string;
  setTarget: (id: string) => void;
  query: string;
  setQuery: (q: string) => void;
}) {
  const [family, group] = useState("");

  const [trigger, setTrigger] = useState<Recipe["trigger"] | "">("");
  const [budget, limit] = useState("");
  const [compatible, filter] = useState(false);
  const layers = project.elements.filter((e) => ids.includes(e.id));
  const text = layers.length === 1 && layers[0]?.type === "text" ? layers[0].content : undefined;
  const result = searchRecipes(recipes, inspect, {
    intent: query,
    limit: recipes.length,
    family,
    trigger: trigger || undefined,
    targetId: target,
    durationBudgetMs: budget ? Number(budget) : undefined,
    ...(compatible && {
      text,
      ids,
      kinds: ids.flatMap((id) => layers.filter((e) => e.id === id).map((e) => e.type)),
    }),
  });
  const byKey = new Map(recipes.map((r) => [keyOf(r), r]));
  return (
    <>
      <details>
        <summary className="cursor-pointer font-semibold">Filters · {result.total} recipes</summary>
        <div className="grid gap-2 py-2">
          <label>
            Family
            <select className={control} value={family} onChange={(e) => group(e.target.value)}>
              <option value="">All families</option>
              {[...new Set(recipes.map((r) => metadata(r).family))].sort().map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <label>
            Trigger
            <select
              className={control}
              value={trigger}
              onChange={(e) => setTrigger(e.target.value as typeof trigger)}
            >
              <option value="">All triggers</option>
              {["load", "hover", "click", "scroll"].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          <label>
            Export target
            <select className={control} value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">All outputs</option>
              {EXPORT_TARGETS.map(targetId).map((id) => (
                <option key={id}>{id}</option>
              ))}
            </select>
          </label>
          <label>
            Time budget (ms)
            <input
              type="number"
              min="1"
              className={control}
              value={budget}
              onChange={(e) => limit(e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={compatible}
              onChange={(e) => filter(e.target.checked)}
            />{" "}
            Match selected layers
          </label>
        </div>
      </details>
      <input
        type="search"
        aria-label="Search recipes"
        placeholder="Search recipes"
        className={control}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="grid max-h-64 gap-1 overflow-auto p-1">
        {result.items.map((item) => {
          const r = byKey.get(keyOf(item))!;
          return (
            <button
              key={keyOf(r)}
              className="rounded-control border border-rule px-3 py-2 text-left wrap-anywhere hover:bg-row-hover aria-pressed:border-accent aria-pressed:text-accent"
              aria-pressed={keyOf(recipe) === keyOf(r)}
              onClick={() => select(r)}
            >
              <strong>{r.name}</strong>
              <span className="block text-label text-ink-soft">
                {r.trigger} · {r.slots[0].count === "one" ? "one" : "one or more"} · v{r.version}
              </span>
            </button>
          );
        })}
        {!result.total && (
          <p>
            Try {result.alternatives.map((id) => id.split("/")[1]).join(", ") || "clearing filters"}
            . Pointer following is unsupported.
          </p>
        )}
      </div>
    </>
  );
}
