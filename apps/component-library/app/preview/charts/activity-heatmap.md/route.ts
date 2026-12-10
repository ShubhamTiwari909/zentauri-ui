import {
  agentDocsResponse,
  getActivityHeatmapMarkdown,
} from "@/lib/agent-docs";

export const dynamic = "force-static";

export function GET() {
  const doc = getActivityHeatmapMarkdown();
  return agentDocsResponse(doc.body, doc.canonicalPath);
}
