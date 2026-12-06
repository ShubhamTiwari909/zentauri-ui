import LiquidGlassPreview from "@/components/preview/liquid-glass";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("liquid-glass");

export const metadata = previewSeoDocumentToMetadata(seo);

export default function LiquidGlassPreviewRoute() {
  return <LiquidGlassPreview seo={seo} />;
}
