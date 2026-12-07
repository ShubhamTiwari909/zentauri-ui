import {
  agentDocsResponse,
  renderInstallationMarkdown,
} from "@/lib/agent-docs";

export const dynamic = "force-static";

export function GET() {
  return agentDocsResponse(
    renderInstallationMarkdown(),
    "/preview/installation",
  );
}
