import SourceCitationPreviewPage from "@/components/preview/source-citation";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("source-citation");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function SourceCitationPreviewRoute() {
  return <SourceCitationPreviewPage seo={seo} />;
}
