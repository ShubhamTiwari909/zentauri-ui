import { cameraPose, depthPose, type Project } from "@motion-studio/core";

/** Transform lists stay compatible across endpoints, so WAAPI interpolates the same scalars. */
export function depthAnimations(project: Project) {
  const scene = project.depth;
  if (!scene) return [];
  const end = scene.durationMs;
  type Frame = { transform?: string; visibility?: string; offset?: number; easing?: string };
  const entries: { id: string | null; frames: Frame[] }[] = [
    { id: null, frames: [0, end].map((t) => ({ transform: cameraPose(scene, t).transform })) },
  ];
  for (const layer of scene.layers) {
    const id = layer.id;
    if (!project.elements.some((e) => e.id === id)) continue;
    entries.push({
      id,
      frames: [0, end].map((t) => ({ transform: depthPose(scene, id, t).transform })),
    });
    if (layer.backface !== "hidden") continue;
    const offsets = new Set([0, 1]);
    const delta = (layer.to?.rotateY ?? layer.rotateY) - layer.rotateY;
    if (delta)
      for (const angle of [-270, -90, 90, 270]) {
        const fraction = (angle - layer.rotateY) / delta;
        if (fraction >= 0 && fraction <= 1) {
          offsets.add(fraction);
          offsets.add(Math.min(1, fraction + 1e-6));
        }
      }
    entries.push({
      id,
      frames: [...offsets]
        .sort((a, b) => a - b)
        .map((offset) => ({
          offset,
          easing: "steps(1, end)",
          visibility: depthPose(scene, id, offset * end).hidden ? "hidden" : "visible",
        })),
    });
  }
  return entries;
}
