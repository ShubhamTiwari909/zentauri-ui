import StreamingResponsePreviewPage from "@/components/preview/streaming-response";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("streaming-response");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function StreamingResponsePreviewRoute() {
  return <StreamingResponsePreviewPage seo={seo} />;
}
