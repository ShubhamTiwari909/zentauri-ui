import ToolApprovalCardPreviewPage from "@/components/preview/tool-approval-card";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("tool-approval-card");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ToolApprovalCardPreviewRoute() {
  return <ToolApprovalCardPreviewPage seo={seo} />;
}
