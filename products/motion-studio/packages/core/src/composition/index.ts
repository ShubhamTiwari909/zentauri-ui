import { canonicalJson, planOperations, type OperationHandler } from "../operations";
import { ProjectSchema, type Project } from "../schema";
import { ancestorsOf, artboardOrigin } from "../tree";
import { isLocked } from "../visibility";
import { layout } from "./layout";
import { checkScene, type SceneFinding } from "./check";
import { estimatedMetrics, sceneOperation, type SceneRequest, type SceneMetrics } from "./brief";
export * from "./brief";
export type { SceneFinding } from "./check";

// Stable content identifier for comparing candidates. The MCP commit uses its SHA-256 digest.
function fingerprint(value: unknown) {
  let hash = 2166136261;
  for (const c of canonicalJson(value)) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(16).padStart(8, "0");
}
export function composeScenes(
  source: Project,
  request: SceneRequest,
  metrics: SceneMetrics = estimatedMetrics,
): SceneCandidate[] {
  const { brief, mode } = sceneOperation.parse(request);
  const sizes =
    mode === "analyze"
      ? [[source.project.width, source.project.height] as [number, number]]
      : brief.sizes;
  return sizes.flatMap((size) =>
    Array.from({ length: mode === "analyze" ? 1 : brief.variants }, (_, variant) => {
      const { project: generated, roleMap, rules } = layout(brief, size, variant, metrics, source);
      const bindings = brief.bindings ?? {};
      if (mode === "layout" && Object.keys(bindings).length)
        throw Error("Use bindings only for fit and analyze.");
      for (const [role, id] of Object.entries(bindings)) {
        const layer = generated.elements.find((e) => e.id === roleMap[role]);
        if (!layer) throw Error("Include " + role + " in this template before mapping it.");
        for (const child of generated.elements)
          if (child.parentId === layer.id) child.parentId = id;
        layer.id = id;
        roleMap[role] = id;
      }
      if (new Set(generated.elements.map((e) => e.id)).size !== generated.elements.length)
        throw Error("Map each role to a distinct layer.");
      const project = mode === "layout" ? generated : ProjectSchema.parse(source);
      const resets: SceneFinding[] = [];
      function reset(elementId: string, suggestion: string) {
        resets.push({
          elementId,
          role: Object.keys(roleMap).find((k) => roleMap[k] === elementId) ?? elementId,
          code: "REVIEW_RESET",
          path: "elements/" + elementId,
          suggestion,
        });
      }
      const pins = new Set(brief.pinned);
      for (const el of source.elements)
        if (el.locked || pins.has(el.id)) {
          pins.add(el.id);
          for (const parent of ancestorsOf(source, el.id)) pins.add(parent.id);
        }
      const fixed = (id: string) =>
        pins.has(id) ||
        isLocked(source, id) ||
        ancestorsOf(source, id).some((p) => brief.pinned.includes(p.id));
      if (mode === "fit") {
        project.project = { ...generated.project };
        if (!source.elements.some((e) => e.id === roleMap.title))
          reset("scene-title", "Start with a scene copy or assign scene-title first.");
        for (const el of generated.elements) {
          const current = project.elements.find((e) => e.id === el.id);
          if (!current && el.id === "scene-surface" && !bindings.surface) continue;
          if (!current) {
            reset(el.id, "Create a new copy to introduce this layer.");
            continue;
          }
          if (fixed(el.id)) continue;
          const nested =
            !el.parentId && current.parentId && Object.values(bindings).includes(el.id);
          if (
            el.type !== current.type ||
            (!nested && current.parentId !== el.parentId) ||
            (nested && ancestorsOf(project, current.id).some((p) => p.frame.rotation))
          ) {
            reset(el.id, "Keep the original hierarchy or start a new copy.");
            continue;
          }
          if (nested && current.parentId) {
            const parent = artboardOrigin(project, current.parentId);
            el.frame.x -= parent.x;
            el.frame.y -= parent.y;
          }
          const { rotation } = current.frame;
          current.frame = { ...el.frame, ...(rotation !== undefined && { rotation }) };
          current.style = { ...current.style, ...el.style };
          if (current.type === "text" && el.type === "text") current.content = el.content;
          if (current.type === "image" && el.type === "image") {
            current.src = el.src;
            current.alt = el.alt;
          }
        }
        for (const el of source.elements)
          if (el.id.startsWith("scene-") && !generated.elements.some((g) => g.id === el.id))
            reset(el.id, "This template omits a layer. Keep it or explicitly remove it first.");
        const dimension = (p: Project, id: string, axis: "width" | "height") => {
          const parent = p.elements.find((l) => l.id === id)?.parentId;
          return p.elements.find((e) => e.id === parent)?.frame[axis] ?? p.project[axis];
        };
        for (const t of project.timelines)
          for (const track of t.tracks) {
            if (!brief.relativeTracks.includes(track.id) || fixed(track.target)) continue;
            if (track.stagger || !(track.property === "x" || track.property === "y")) {
              reset(track.target, "Tag only direct X or Y translations as relative.");
              continue;
            }
            const axis = track.property === "x" ? "width" : "height";
            const ratio =
              dimension(project, track.target, axis) / dimension(source, track.target, axis);
            for (const key of track.keyframes) if (typeof key.v === "number") key.v *= ratio;
          }
      }
      if (mode === "analyze" || mode === "fit") {
        // Fit re-lays only the template's roles. Check every other top-level layer too, so one
        // that ends up off the new artboard is reported instead of silently left behind.
        for (const el of source.elements)
          if (!Object.values(roleMap).includes(el.id) && !el.parentId)
            roleMap["layer-" + el.id] = el.id;
      }
      const parsed = ProjectSchema.parse(project);
      const report = checkScene(parsed, roleMap, metrics, rules.gutter);
      return {
        project: parsed,
        roleMap,
        rules,
        variant,
        metricVersion: metrics.version,
        brand: brief.brand,
        fingerprint: fingerprint([metrics.version, parsed]),
        ...report,
        resets,
      };
    }),
  );
}
export type SceneCandidate = {
  project: Project;
  roleMap: Record<string, string>;
  rules: {
    gutter: number;
    column: number;
    columns: number;
    gap: number;
    spans: number;
    spacing: number;
    align: "left" | "center" | "right";
  };
  variant: number;
  metricVersion: string;
  brand: ReturnType<typeof sceneOperation.parse>["brief"]["brand"];
  fingerprint: string;
  resets: SceneFinding[];
} & ReturnType<typeof checkScene>;

export function scenePlanner(
  metrics: SceneMetrics = estimatedMetrics,
  review?: (family: SceneCandidate[]) => void,
): OperationHandler {
  return (source, raw, changes) => {
    const error = (message: string) => ({
      code: "INVALID_SCENE",
      path: "composeScene",
      message,
      suggestion: "Review role IDs, template, choice and source layers.",
    });
    try {
      const request = sceneOperation.parse(raw);
      const family = composeScenes(source, request, metrics);
      const candidate = family[request.choice];
      if (!candidate) return error("Choose an available scene variant.");
      review?.(family);
      if (request.mode === "analyze") return;
      if (
        request.mode === "layout" &&
        source.elements.length + source.timelines.length > 0 &&
        (!request.replace ||
          request.brief.pinned.length > 0 ||
          source.elements.some((e) => e.locked))
      )
        return error(
          "Start in an empty project, fit existing roles, or explicitly replace an unlocked project.",
        );
      if (candidate.resets.length)
        return error(candidate.resets.map((r) => r.elementId + " · " + r.suggestion).join(" "));
      if (canonicalJson(source) !== canonicalJson(candidate.project)) {
        changes.push({
          timelineId: "",
          path: "project",
          before: source.project,
          after: candidate.project.project,
        });
        if (!candidate.project.depth) delete source.depth;
        Object.assign(source, candidate.project);
      }
    } catch (e) {
      return error(e instanceof Error ? e.message : "Invalid scene");
    }
  };
}
export function planScene(
  source: Project,
  request: SceneRequest,
  metrics: SceneMetrics = estimatedMetrics,
): ReturnType<typeof planOperations> {
  return planOperations(source, [request], new Map([["composeScene", scenePlanner(metrics)]]));
}
