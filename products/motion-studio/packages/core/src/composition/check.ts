import type { Project } from "../schema";
import { ancestorsOf, artboardOrigin, resolveForPlayback } from "../tree";
import { isHidden } from "../visibility";
import { sampleProject, projectDuration } from "../sample";
import type { SceneMetrics } from "./brief";

function luminance(color: string) {
  const hex =
    color.length === 4
      ? color
          .slice(1)
          .split("")
          .map((c) => c + c)
          .join("")
      : color.slice(1);
  return [0.2126, 0.7152, 0.0722].reduce((sum, factor, i) => {
    const v = parseInt(hex.slice(i * 2, i * 2 + 2), 16) / 255;
    return sum + factor * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  }, 0);
}
export type SceneFinding = {
  code: string;
  role: string;
  elementId: string;
  path: string;
  suggestion: string;
};
export function checkScene(
  project: Project,
  roleMap: Record<string, string>,
  metrics: SceneMetrics,
  gutter: number,
) {
  const { width, height } = project.project;
  const findings: SceneFinding[] = [];
  const bounds: Record<
    string,
    {
      x: number;
      y: number;
      width: number;
      height: number;
      measuredWidth?: number;
      measuredHeight?: number;
    }
  > = {};
  const focal: { role: string; score: number }[] = [];
  const surface =
    project.elements.find((el) => el.id === roleMap.surface)?.style.backgroundColor ?? "#ffffff";
  function issue(code: string, role: string, suggestion: string) {
    const elementId = roleMap[role]!;
    findings.push({ code, role, elementId, path: "elements/" + elementId, suggestion });
  }
  const roles = Object.entries(roleMap).filter(([role]) => role !== "surface");
  for (const [role, id] of roles) {
    const el = project.elements.find((e) => e.id === id);
    if (!el) {
      issue("MISSING_ROLE", role, "Create or map this layer before fitting.");
      continue;
    }
    const box = { ...el.frame, ...artboardOrigin(project, id) };
    bounds[role] = box;
    if (isHidden(project, id) || el.style.opacity === 0)
      issue("HIDDEN", role, "Show this layer before delivery.");
    if (
      box.x < 0 ||
      box.y < 0 ||
      box.x + box.width > width + 0.01 ||
      box.y + box.height > height + 0.01
    )
      issue("OFF_SCREEN", role, "Increase the artboard or unpin this layer.");
    else if (
      Math.min(box.x, box.y, width - box.x - box.width, height - box.y - box.height) <
      gutter - 0.01
    )
      issue("SAFE_MARGIN", role, "Increase the margin or reduce the type scale.");
    if (box.width < (role === "action" ? 120 : 160) || (role === "action" && box.height < 44))
      issue("TOO_SMALL", role, "Use a larger frame for this role.");
    let contrast = 1;
    if (el.type === "text") {
      const {
        fontSize = 16,
        fontWeight = 400,
        fontFamily = "system",
        lineHeight = 1.1,
        color = "#000000",
        backgroundColor = surface,
      } = el.style;
      const measured = metrics.measure({
        text: el.content,
        width: box.width,
        fontSize,
        fontWeight,
        fontFamily,
        lineHeight,
      });
      Object.assign(box, { measuredWidth: measured.width, measuredHeight: measured.height });
      if (measured.width > box.width + 0.5 || measured.height > box.height + 0.5)
        issue(
          "TEXT_OVERFLOW",
          role,
          "Widen the frame, insert a line break or lower the type scale.",
        );
      const a = luminance(color),
        b = luminance(backgroundColor);
      contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const min = fontSize >= 24 || (fontSize >= 18.67 && fontWeight >= 700) ? 3 : 4.5;
      if (contrast < min)
        issue("LOW_CONTRAST", role, "Choose colors with at least " + min + ":1 contrast.");
      if (
        color.length === 9 ||
        backgroundColor.length === 9 ||
        el.style.gradient ||
        el.style.opacity !== undefined
      )
        issue("CHECK_PAINT", role, "Review composited contrast in the rendered scene.");
    }
    const distance = Math.hypot(
      (box.x + box.width / 2) / width - 0.5,
      (box.y + box.height / 2) / height - 0.4,
    );
    focal.push({
      role,
      score: Math.round(
        100 *
          ((role === "title" ? 2 : role === "action" ? 1 : 0) +
            (box.width * box.height) / (width * height) +
            contrast / 21 -
            distance),
      ),
    });
  }
  const entries = Object.entries(bounds);
  entries.forEach(([role, a], i) => {
    for (const [, b] of entries.slice(i + 1))
      if (
        a.x < b.x + b.width - 0.01 &&
        b.x < a.x + a.width - 0.01 &&
        a.y < b.y + b.height - 0.01 &&
        b.y < a.y + a.height - 0.01
      ) {
        issue("OVERLAP", role, "Unpin or reposition overlapping content.");
        break;
      }
  });
  const duration = projectDuration(project);
  if (duration > 0) {
    const resolved = resolveForPlayback(project);
    const times = new Set(Array.from({ length: 21 }, (_, i) => (i * duration) / 20));
    for (const timeline of project.timelines)
      if (timeline.trigger.type === "load")
        for (const track of timeline.tracks) {
          for (const key of track.keyframes) {
            if (times.size >= 128) break;
            times.add(key.t);
          }
        }
    const chains = entries.map(([role, box]) => ({
      role,
      box,
      ids: [roleMap[role]!, ...ancestorsOf(project, roleMap[role]!).map((e) => e.id)],
    }));
    const seen = new Set<string>();
    for (const t of times) {
      const values = sampleProject(resolved, t);
      for (const { role, box, ids } of chains) {
        let { x, y } = box,
          opacity = 1;
        for (const id of ids) {
          const v = values.get(id);
          x += Number(v?.x ?? 0);
          y += Number(v?.y ?? 0);
          opacity *= Number(v?.opacity ?? 1);
        }
        if (
          !seen.has(role) &&
          ((opacity > 0.1 &&
            (x < 0 || y < 0 || x + box.width > width + 0.01 || y + box.height > height + 0.01)) ||
            (t >= duration * 0.8 && opacity < 0.5))
        ) {
          issue(
            "MOTION_BOUNDS",
            role,
            "Review translation and opacity at " + Math.round(t) + " ms.",
          );
          seen.add(role);
        }
      }
    }
  }
  return {
    bounds,
    findings,
    focalHeuristic: focal.sort((a, b) => b.score - a.score),
    review:
      "Review hierarchy manually. Contrast assumes solid colors. Motion samples check load translation and opacity, including the final 20%.",
  };
}
