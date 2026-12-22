import ValidationSummaryPreviewPage from "@/components/preview/validation-summary";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("validation-summary");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ValidationSummaryPreviewRoute() {
  return <ValidationSummaryPreviewPage seo={seo} />;
}
