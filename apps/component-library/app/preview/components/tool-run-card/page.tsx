import ToolRunCardPreviewPage from "@/components/preview/tool-run-card";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("tool-run-card");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ToolRunCardPreviewRoute() {
  return <ToolRunCardPreviewPage seo={seo} />;
}
