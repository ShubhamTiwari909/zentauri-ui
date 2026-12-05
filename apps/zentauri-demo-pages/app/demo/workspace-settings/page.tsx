import type { Metadata } from "next";

import { DemoPageFrame } from "@/components/workflows/demo-page-frame";
import { WorkspaceSettings } from "@/components/workflows/workspace-settings";

export const metadata: Metadata = {
  title: "Workspace Settings · Zentauri UI",
  description:
    "Try autosaving preferences, permissions, and confirmation for resetting workspace settings.",
};

export default function WorkspaceSettingsPage() {
  return (
    <DemoPageFrame
      title="Workspace Settings"
      description="Edit a sample workspace and switch between owner and viewer. Changes are saved in this browser."
    >
      <WorkspaceSettings />
    </DemoPageFrame>
  );
}
