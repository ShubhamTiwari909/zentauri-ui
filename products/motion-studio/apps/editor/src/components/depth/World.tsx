import { createContext, useContext, type ReactNode, type CSSProperties } from "react";
import { cameraPose, depthPose, type Project, type MotionElement } from "@motion-studio/core";

const Clock = createContext(0);
export function World({
  project,
  time,
  children,
}: {
  project: Project;
  time: number;
  children: ReactNode;
}) {
  if (!project.depth) return <>{children}</>;
  const { transform, transformOrigin } = cameraPose(project.depth, time);
  return (
    <Clock.Provider value={time}>
      <div
        data-ms-world=""
        style={{
          position: "absolute",
          inset: 0,
          transformStyle: "preserve-3d",
          transform,
          transformOrigin,
        }}
      >
        {children}
      </div>
    </Clock.Provider>
  );
}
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
