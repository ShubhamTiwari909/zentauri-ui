import { createContext, useContext, type CSSProperties } from "react";
import { depthPose, type Project, type MotionElement } from "@motion-studio/core";

export const Clock = createContext(0);
export function useDepth(
  project: Project,
  element: MotionElement,
  flat: CSSProperties,
): CSSProperties {
  const time = useContext(Clock);
  const scene = project.depth;
  if (!scene) return flat;
  const layer = scene.layers.find((l) => l.id === element.id);
  const pose = depthPose(scene, element.id, time);
  return {
    ...flat,
    ...(element.type === "group" && { transformStyle: "preserve-3d" }),
    ...(layer && {
      backfaceVisibility: layer.backface,
      transform: [flat.transform, pose.transform].filter(Boolean).join(" "),
    }),
    ...(pose.hidden && { visibility: "hidden", pointerEvents: "none" }),
  };
}
