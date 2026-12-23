import ResponseActionsPreviewPage from "@/components/preview/response-actions";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("response-actions");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ResponseActionsPreviewRoute() {
  return <ResponseActionsPreviewPage seo={seo} />;
}
