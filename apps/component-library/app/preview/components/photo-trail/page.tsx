import PhotoTrailPreview from "@/components/preview/photo-trail";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("photo-trail");

export const metadata = previewSeoDocumentToMetadata(seo);

export default function PhotoTrailPreviewRoute() {
  return <PhotoTrailPreview seo={seo} />;
}
