import StoryViewerPreview from "@/components/preview/story-viewer";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("story-viewer");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function StoryViewerRoute() {
  return <StoryViewerPreview seo={seo} />;
}
