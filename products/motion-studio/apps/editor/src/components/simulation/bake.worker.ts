import { planOperations, type Project, type Operation } from "@motion-studio/core";
self.onmessage = ({ data }: MessageEvent<{ project: Project; operation: Operation }>) => {
  self.postMessage(planOperations(data.project, [data.operation]));
};
