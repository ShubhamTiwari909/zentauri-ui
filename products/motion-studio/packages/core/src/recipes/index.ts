import { ProjectSchema, type Project, type Track } from "../schema";
import { timelineDuration } from "../sample";
import { isLocked } from "../visibility";
import { staggerChildren, splitText } from "../split";
import type { OperationChange, OperationIssue } from "../operations";
import {
  RecipeSchema,
  RecipeInputSchema,
  resolveParameters,
  type Recipe,
  type RecipeInput,
} from "./schema";
export * from "./schema";

export function recipeIssue(
  message: string,
  path: string,
  code = "INVALID_RECIPE",
): OperationIssue {
  return {
    code,
    path,
    message,
    suggestion: "Check the recipe, bindings and parameters before previewing again.",
  };
}
type Expansion =
  | { ok: false; issues: OperationIssue[] }
  | { ok: true; project: Project; changes: OperationChange[]; timelineId: string };

function allocate(used: Set<string>, base: string) {
  let id = base;
  for (let i = 2; used.has(id); i++) id = base + "-" + i;
  used.add(id);
  return id;
}

/** Expand one ordered slot into ordinary v8 tracks. No library reference survives in the project. */
export function expandRecipe(source: Project, definition: Recipe, input: RecipeInput): Expansion {
  const fail = (message: string, path: string): Expansion => ({
    ok: false,
    issues: [recipeIssue(message, path)],
  });
  const parsed = RecipeSchema.safeParse(definition);
  const options = RecipeInputSchema.safeParse(input);
  const baseline = ProjectSchema.safeParse(source);
  if (!parsed.success || !options.success || !baseline.success) {
    const errors = parsed.error ?? options.error ?? baseline.error!;
    return {
      ok: false,
      issues: errors.issues.map((i) => recipeIssue(i.message, i.path.join("."))),
    };
  }
  const project = baseline.data;
  const recipe = parsed.data;
  const { bindings, conflicts = {} } = options.data;
  const slot = recipe.slots[0];
  const ids = bindings[slot.name];
  if (
    !Array.isArray(ids) ||
    Object.keys(bindings).length !== 1 ||
    new Set(ids).size !== ids.length ||
    (slot.count === "one" && ids.length !== 1)
  )
    return fail(
      "Bind " +
        (slot.count === "one" ? "one layer" : "one or more distinct layers") +
        " to " +
        slot.name,
      "bindings." + slot.name,
    );
  let params;
  try {
    params = resolveParameters(recipe, options.data);
  } catch (error) {
    return fail((error as Error).message, "params");
  }
  const used = new Set(project.timelines.flatMap((t) => [t.id, ...t.tracks.map((k) => k.id)]));
  const timelineId = allocate(used, recipe.id.replace("/", "-"));
  const tracks: Track[] = [];
  const changes: OperationChange[] = [];
  const issues: OperationIssue[] = [];
  const resolved = new Set<string>();
  for (const [index, id] of ids.entries()) {
    const el = project.elements.find((e) => e.id === id);
    const path = "bindings." + slot.name + "." + index;
    if (!el || !slot.kinds.includes(el.type))
      return fail("Choose " + slot.kinds.join(", ") + " for " + slot.name, path);
    if (isLocked(project, id)) return fail("Unlock " + el.name + " and its parent first", path);
    if (
      recipe.split &&
      (el.type !== "text" ||
        !splitText(el.content, recipe.split).some((run) => run.kind === "word"))
    )
      return fail("Choose text containing words", path);
    if (
      recipe.tracks.some((t) => t.property === "draw") &&
      (el.style.strokeWidth === 0 ||
        (el.style.stroke?.endsWith("00") && el.style.stroke.length === 9))
    )
      return fail("Choose a path with a visible stroke", path);
    for (const spec of recipe.tracks) {
      let skip = false;
      const priorChanges = changes.length;
      for (const timeline of project.timelines) {
        for (const old of [...timeline.tracks]) {
          if (
            old.property !== spec.property &&
            !(old.property === "along" && ["x", "y", "rotate"].includes(spec.property))
          )
            continue;
          const shared =
            old.stagger && old.target !== id && staggerChildren(project, old.target).includes(id);
          if (old.target !== id && !shared) continue;
          const key = timeline.id + "/" + old.id;
          const choice = conflicts[key];
          resolved.add(key);
          if (choice === "skip") {
            skip = true;
            continue;
          }
          if (shared || old.property === "along" || (old.stagger && el.type === "group"))
            return fail(
              "Shared stagger or path motion owns " +
                el.name +
                " · " +
                spec.property +
                ". Remove that dependency explicitly.",
              key,
            );
          if (choice !== "replace") {
            issues.push({
              ...recipeIssue(
                el.name + " · " + spec.property + " in " + timeline.name,
                key,
                "RECIPE_CONFLICT",
              ),
              timelineId: timeline.id,
              trackId: old.id,
              suggestion: "Choose skip or replace for " + key,
            });
            continue;
          }
          timeline.tracks.splice(timeline.tracks.indexOf(old), 1);
          changes.push({
            timelineId: timeline.id,
            trackId: old.id,
            path: key,
            before: old,
            after: null,
          });
        }
      }
      if (skip && changes.length !== priorChanges)
        return fail(
          "Conflicting choices for the same property. Skip all owners or replace them together.",
          path,
        );
      if (skip) continue;
      const property = spec.property;
      const track: Track = {
        id: allocate(used, timelineId + "-" + id + "-" + property),
        target: id,
        property,
        ...(recipe.split && { stagger: { from: "first", each: params.eachMs!, by: recipe.split } }),
        keyframes: spec.keys.map((k) => {
          const t =
            Math.round((k.t * params.durationMs) / recipe.parameters.durationMs) +
            index * (params.eachMs ?? 0);
          const ease = k.ease === "parameter" ? params.ease : k.ease;
          const offset = k.distance ? (k.distance === "add" ? 1 : -1) * params.distancePx! : 0;
          const v =
            property === "opacity"
              ? k.value * (recipe.split ? 1 : (el.style.opacity ?? 1))
              : k.value + offset;
          return { t, v, ...(ease && { ease }) };
        }),
      };
      tracks.push(track);
      changes.push({
        timelineId,
        trackId: track.id,
        path: timelineId + "/" + track.id,
        before: null,
        after: track,
      });
    }
  }
  if (issues.length) return { ok: false, issues };
  if (Object.keys(conflicts).some((k) => !resolved.has(k)))
    return fail("Conflict changed. Review again.", "conflicts");
  if (!tracks.length) return fail("All tracks skipped. Cancel or replace a track.", "conflicts");
  project.timelines.push({
    id: timelineId,
    name: recipe.name,
    markers: [],
    tracks,
    trigger:
      recipe.trigger === "load"
        ? { type: "load" }
        : recipe.trigger === "click"
          ? { type: "click", target: ids[0]!, action: "restart" }
          : recipe.trigger === "scroll"
            ? { type: "scroll", target: ids[0]!, start: [0, 1], end: [1, 0] }
            : { type: "hover", target: ids[0]! },
  });
  const result = ProjectSchema.safeParse(project);
  if (!result.success)
    return {
      ok: false,
      issues: result.error.issues.map((i) => recipeIssue(i.message, i.path.join("."))),
    };
  if (timelineDuration(result.data.timelines.at(-1)!, result.data) > 3600000)
    return fail(
      "Reduce the spacing or word count to keep playback within one hour.",
      "params.eachMs",
    );
  return { ok: true, project: result.data, changes, timelineId };
}

/** Capture one layer's load animation, keeping the delay between properties. */
export function extractRecipe(
  project: Project,
  target: string,
  name: string,
  slot: string,
): Recipe {
  const el = project.elements.find((e) => e.id === target);
  if (!el || isLocked(project, target)) throw Error("Choose one unlocked layer.");
  const owners = project.timelines.filter((t) =>
    t.tracks.some(
      (k) =>
        k.target === target || (k.stagger && staggerChildren(project, k.target).includes(target)),
    ),
  );
  const owner = owners[0];
  if (!owner || owners.length !== 1 || owner.trigger.type !== "load")
    throw Error("Choose one load timeline without other triggers or cross-timeline dependencies.");
  const tracks = owner.tracks.filter(
    (k) =>
      k.target === target || (k.stagger && staggerChildren(project, k.target).includes(target)),
  );
  if (tracks.some((k) => k.stagger || k.path || !["x", "y", "opacity"].includes(k.property)))
    throw Error(
      "Only independent X, Y and opacity tracks can be saved. Remove path, split or stagger dependencies.",
    );
  const times = tracks.flatMap((k) => k.keyframes.map((f) => f.t));
  if (times.length > 300) throw Error("Limit each property to 100 keys.");
  const start = Math.min(...times),
    durationMs = Math.max(...times) - start;
  const opacity = el.style.opacity ?? 1;
  if (!opacity && tracks.some((k) => k.property === "opacity"))
    throw Error("Use a positive resting opacity.");
  const slug = name
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.join("-");
  if (!slug) throw Error("Include a letter or number in the recipe name.");
  return RecipeSchema.parse({
    formatVersion: 1,
    id: "local/r-" + slug,
    version: "1.0.0",
    name,
    owner: "Local",
    license: "Private",
    preview: el.type,
    description: "Captured from " + el.name,
    category: "Personal",
    tags: ["local"],
    dependencies: [],
    reducedMotion: "rest",
    trigger: "load",
    slots: [{ name: slot, count: "oneOrMore", kinds: [el.type] }],
    parameters: { durationMs, eachMs: 80 },
    tracks: tracks.map((k) => ({
      property: k.property,
      keys: k.keyframes.map((f) => ({
        t: f.t - start,
        value: Number(f.v) / (k.property === "opacity" ? opacity : 1),
        ...(f.ease && { ease: f.ease }),
      })),
    })),
  });
}
