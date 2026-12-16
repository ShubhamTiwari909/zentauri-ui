import {
  expandStagger,
  isInteractive,
  markerTimes,
  passDuration,
  projectDuration,
  type Project,
} from "@motion-studio/core";
import { stageMarkup, cssClasses } from "../markup";
import { generateCss } from "../css";

export function referencePage(project: Project) {
  return {
    html:
      '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="./styles.css"><body>' +
      stageMarkup(project, "html", cssClasses(project), { tag: "section" }).join("\n"),
    css: generateCss(project, { page: true, startingState: false }),
  };
}

export function probeTimes(project: Project, limit: number) {
  const end = projectDuration(project);
  const samples = new Set([0, end, end / 2]);
  const add = (t: number) => {
    if (t >= 0 && t <= end && samples.size < limit) samples.add(t);
  };
  for (const timeline of expandStagger(project).timelines) {
    if (isInteractive(timeline)) continue;
    const d = passDuration(timeline);
    if (!d) continue;
    const points = new Set([
      0,
      d,
      ...timeline.markers.map((m) => m.t),
      ...timeline.tracks.flatMap((track) => track.keyframes.map((k) => k.t)),
    ]);
    for (const key of points) {
      for (const time of timeline.playback ? markerTimes(key, d, timeline.playback) : [key]) {
        add(time);
        add(time - 1);
        add(time + 1);
        if (key === d && timeline.playback) add(time + timeline.playback.gapMs / 2);
      }
      if (samples.size >= limit) break;
    }
  }
  return [...samples].slice(0, limit).sort((a, b) => a - b);
}

type Rect = { x: number; y: number; width: number; height: number };
export type LayerBounds = Rect & {
  id: string;
  parent: string | null;
  opacity: number;
  missing: boolean;
  clips: boolean;
};
export type SceneMetrics = { stage: Rect; layers: LayerBounds[] };
export type SceneIssue = {
  elementId: string;
  code: string;
  severity: "warning" | "error" | "incomplete";
  message: string;
  path: string;
  suggestion: string;
};
export type VisualFrame = SceneMetrics & {
  width: number;
  time: number;
  png: string;
  diff?: string;
  changedPixels?: number;
  issues: SceneIssue[];
};
export type VisualReport = {
  version: 1;
  projectId: string;
  revision: number;
  digest: string;
  artifactDigest?: string;
  mode: "frame" | "sheet" | "preview";
  source: "artifact" | "reference";
  browser: string;
  scale: 1;
  height: number;
  reduced: boolean;
  assets: "ready" | "missing";
  frames: VisualFrame[];
  status: "passed" | "failed" | "incomplete";
};

const outside = (a: Rect, b: Rect) =>
  a.x < b.x - 0.5 ||
  a.y < b.y - 0.5 ||
  a.x + a.width > b.x + b.width + 0.5 ||
  a.y + a.height > b.y + b.height + 0.5;
export function diagnoseScene(
  scene: SceneMetrics,
  width: number,
  height: number,
  terminal: boolean,
  expected?: SceneMetrics,
) {
  const issues: SceneIssue[] = [];
  const byId = new Map(scene.layers.map((layer) => [layer.id, layer]));
  const issue = (
    elementId: string,
    code: string,
    message: string,
    suggestion: string,
    severity: SceneIssue["severity"] = "error",
  ) => {
    issues.push({ elementId, code, message, suggestion, severity, path: "elements/" + elementId });
  };
  for (const [i, l] of scene.layers.entries()) {
    if (l.missing)
      issue(
        l.id,
        "asset",
        "Image or font unavailable",
        "Embed the image or install the requested font.",
        "incomplete",
      );
    if (terminal && (l.opacity <= 0.001 || !l.width || !l.height))
      issue(
        l.id,
        "hidden",
        "Invisible at the end",
        "Check the final opacity and scale.",
        "warning",
      );
    if (l.opacity <= 0.001) continue;
    if (outside(l, { x: 0, y: 0, width, height }))
      issue(l.id, "viewport", "Outside viewport", "Move the layer into the visible viewport.");
    if (outside(l, scene.stage))
      issue(l.id, "stage", "Clipped by stage", "Check stage dimensions.");
    let parent = l.parent;
    while (parent) {
      const p = byId.get(parent);
      if (!p) break;
      if (p.clips && outside(l, p))
        issue(l.id, "parent", "Clipped by " + parent, "Resize the parent or adjust the offset.");
      parent = p.parent;
    }
    const other = scene.layers
      .slice(0, i)
      .find(
        (b) =>
          b.parent === l.parent &&
          b.opacity > 0 &&
          l.x < b.x + b.width &&
          l.x + l.width > b.x &&
          l.y < b.y + b.height &&
          l.y + l.height > b.y,
      );
    if (other)
      issue(l.id, "overlap", "Overlaps " + other.id, "Check stacking if unintentional.", "warning");
  }
  if (expected)
    for (const ref of expected.layers) {
      const actual = byId.get(ref.id);
      if (
        !actual ||
        Math.abs(actual.opacity - ref.opacity) > 0.01 ||
        (["x", "y", "width", "height"] as const).some((k) => Math.abs(actual[k] - ref[k]) > 0.5)
      )
        issue(ref.id, "drift", "Export differs from reference", "Check timing, easing and layout.");
    }
  return issues;
}
