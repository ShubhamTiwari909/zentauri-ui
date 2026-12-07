import {
  agentDocsResponse,
  componentMarkdownParams,
  getComponentMarkdown,
} from "@/lib/agent-docs";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return componentMarkdownParams();
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ markdown: string }> },
) {
  const doc = getComponentMarkdown((await params).markdown);
  return doc
    ? agentDocsResponse(doc.body, doc.canonicalPath)
    : new Response(null, { status: 404 });
}
