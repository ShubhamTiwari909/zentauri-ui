import type { Recipe } from "../recipes";
import { splitText } from "../split";

export type RecipeQuery = {
  intent?: string | undefined;
  family?: string | undefined;
  trigger?: Recipe["trigger"] | undefined;
  kinds?: Recipe["slots"][0]["kinds"] | undefined;
  ids?: string[] | undefined;
  text?: string | undefined;
  durationBudgetMs?: number | undefined;
  targetId?: string | undefined;
  reduced?: boolean | undefined;
  offset?: number | undefined;
  limit?: number | undefined;
};
export type RecipeInfo = {
  family: string;
  tags: string[];
  supportedOutputs: string[];
  reviewOutputs: string[];
  performance: string;
};
export function searchRecipes(
  recipes: Recipe[],
  info: (recipe: Recipe) => RecipeInfo,
  q: RecipeQuery = {},
) {
  const intent = q.intent?.trim().toLowerCase() ?? "";
  const terms = [...new Set(intent.split(/\s+/).filter(Boolean))];
  const excluded: { id: string; version: string; reason: string }[] = [];
  const ranked = recipes
    .flatMap((r) => {
      const { id, version, name, trigger, split, parameters } = r;
      const slot = r.slots[0];
      const exclude = (reason: string) => {
        excluded.push({ id, version, reason });
        return [];
      };
      const count = q.kinds?.length ?? 1;
      if (
        count < 1 ||
        count > 64 ||
        (slot.count === "one" && count !== 1) ||
        q.kinds?.some((k) => !slot.kinds.includes(k))
      )
        return exclude(
          "Choose " + (slot.count === "one" ? "one " : "one or more ") + slot.kinds.join(", "),
        );
      if (q.trigger && q.trigger !== trigger) return exclude("Requires " + trigger);
      const meta = info(r);
      if (q.family && q.family !== meta.family) return exclude("Family · " + meta.family);
      if (q.targetId && !meta.supportedOutputs.includes(q.targetId))
        return exclude("Unsupported output " + q.targetId);
      const ids = q.ids ?? Array.from({ length: count }, (_, i) => "layer-" + (i + 1));
      if (ids.length !== count || new Set(ids).size !== count)
        return exclude("Bind distinct IDs in order");
      const pieces =
        split && q.text !== undefined
          ? splitText(q.text, split).reduce(
              (n, run) => n + (run.kind === "word" ? run.pieces.length : 0),
              0,
            )
          : count;
      if (!pieces) return exclude("Choose nonempty text");
      const durationMs =
        Math.max(...r.tracks.map((t) => t.keys.at(-1)!.t)) +
        (pieces - 1) * (parameters.eachMs ?? 0);
      if (durationMs > (q.durationBudgetMs ?? 3600000))
        return exclude("Needs " + durationMs + " ms");
      const tags = meta.tags.map((t) => t.toLowerCase());
      const matchedTags = terms.filter((t) => tags.includes(t));
      const title = name.toLowerCase();
      const fields = [id, title, r.description.toLowerCase(), ...tags];
      const hits = terms.filter((t) => fields.some((f) => f.includes(t))).length;
      const warnings = [
        ...(meta.performance ? [meta.performance] : []),
        ...(split && q.text === undefined
          ? ["Duration for one piece. Supply text for total."]
          : []),
        ...(q.targetId && meta.reviewOutputs.includes(q.targetId)
          ? ["Review export approximation."]
          : []),
        ...(q.reduced ? ["Reduced motion uses a still."] : []),
      ];
      const score =
        (intent === id || intent === title
          ? 10000
          : title.startsWith(intent) && intent
            ? 1000
            : 0) +
        matchedTags.length * 10 +
        hits;
      return [
        {
          score,
          hits,
          item: {
            id,
            version,
            name,
            family: meta.family,
            trigger,
            matchedTags,
            bindings: { [slot.name]: ids },
            durationMs,
            supportedOutputs: meta.supportedOutputs,
            warnings,
          },
        },
      ];
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        (q.durationBudgetMs ? b.item.durationMs - a.item.durationMs : 0) ||
        a.item.warnings.length - b.item.warnings.length ||
        (a.item.id === b.item.id
          ? a.item.version.localeCompare(b.item.version)
          : a.item.id < b.item.id
            ? -1
            : 1),
    );
  const matches = ranked.filter((r) => !terms.length || r.hits).map((r) => r.item);
  const start = q.offset ?? 0,
    end = start + (q.limit ?? 10);
  return {
    items: matches.slice(start, end),
    total: matches.length,
    nextOffset: end < matches.length ? end : null,
    excluded,
    alternatives: matches.length ? [] : ranked.slice(0, 3).map((r) => r.item.id),
  };
}
