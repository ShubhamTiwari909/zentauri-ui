import { cameraPose, type Project } from "@motion-studio/core";
import { depthAnimations } from "@motion-studio/engines";

export function depthLines(project: Project) {
  const scene = project.depth;
  if (!scene) return { prepare: [], animations: [], cleanup: [] };
  const prepare = [
    'const world = stage.querySelector("[data-ms-world]");',
    "world.style.transformOrigin = " + JSON.stringify(cameraPose(scene, 0).transformOrigin) + ";",
  ];
  for (const el of project.elements) {
    const node = "el(" + JSON.stringify(el.id) + ")";
    if (el.type === "group") prepare.push(node + '.style.transformStyle = "preserve-3d";');
    if (scene.layers.some((l) => l.id === el.id && l.backface === "hidden"))
      prepare.push(node + '.style.backfaceVisibility = "hidden";');
  }
  const animations = depthAnimations(project).map(
    ({ id, frames }) =>
      "  animate(" +
      (id === null ? "world" : "el(" + JSON.stringify(id) + ")") +
      ", " +
      JSON.stringify(frames) +
      ", " +
      Math.max(scene.durationMs, 1) +
      "),",
  );
  return { prepare, animations, cleanup: ["media.removeEventListener('change', onMotionChange);"] };
}
