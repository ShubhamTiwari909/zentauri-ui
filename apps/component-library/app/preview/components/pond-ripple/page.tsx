import PondRipplePreview from "@/components/preview/pond-ripple";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("pond-ripple");

export const metadata = previewSeoDocumentToMetadata(seo);

export default function PondRipplePreviewRoute() {
  return <PondRipplePreview seo={seo} />;
}
