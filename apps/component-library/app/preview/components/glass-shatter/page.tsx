import GlassShatterPreview from "@/components/preview/glass-shatter";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("glass-shatter");

export const metadata = previewSeoDocumentToMetadata(seo);

export default function GlassShatterPreviewRoute() {
  return <GlassShatterPreview seo={seo} />;
}
