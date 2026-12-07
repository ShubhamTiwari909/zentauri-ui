import { agentDocsResponse, renderLlmsIndex } from "@/lib/agent-docs";

export const dynamic = "force-static";

export function GET() {
  return agentDocsResponse(renderLlmsIndex());
}
