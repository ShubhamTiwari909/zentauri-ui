import TimeFieldPreviewPage from "@/components/preview/time-field";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("time-field");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function TimeFieldPreviewRoute() {
  return <TimeFieldPreviewPage seo={seo} />;
}
