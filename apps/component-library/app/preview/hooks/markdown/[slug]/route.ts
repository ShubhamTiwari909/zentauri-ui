import { agentDocsResponse, getHookMarkdown } from "@/lib/agent-docs";
import { HOOK_PREVIEW_SLUGS } from "@/lib/hook-preview-registry";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return HOOK_PREVIEW_SLUGS.map((slug) => ({ slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const doc = getHookMarkdown((await params).slug);
  return doc
    ? agentDocsResponse(doc.body, doc.canonicalPath)
    : new Response(null, { status: 404 });
}
