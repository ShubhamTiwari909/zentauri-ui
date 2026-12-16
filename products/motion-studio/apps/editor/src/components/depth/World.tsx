import type { ReactNode } from "react";
import { cameraPose, type Project } from "@motion-studio/core";
import { Clock } from "./useDepth";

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
