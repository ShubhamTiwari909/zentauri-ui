import FollowTextPreview from "@/components/preview/follow-text";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("follow-text");

export const metadata = previewSeoDocumentToMetadata(seo);

export default function FollowTextPreviewRoute() {
  return <FollowTextPreview seo={seo} />;
}
