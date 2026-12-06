import SunsetScrollPreview from "@/components/preview/sunset-scroll";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("sunset-scroll");

export const metadata = previewSeoDocumentToMetadata(seo);

export default function SunsetScrollPreviewRoute() {
  return <SunsetScrollPreview seo={seo} />;
}
