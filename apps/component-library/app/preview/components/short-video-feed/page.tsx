import ShortVideoFeedPreview from "@/components/preview/short-video-feed";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("short-video-feed");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ShortVideoFeedRoute() {
  return <ShortVideoFeedPreview seo={seo} />;
}
