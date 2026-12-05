import SilkPagePreview from "@/components/preview/silk-page";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("silk-page");

export const metadata = previewSeoDocumentToMetadata(seo);

export default function SilkPagePreviewRoute() {
  return <SilkPagePreview seo={seo} />;
}
