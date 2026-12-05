import PourScrollPreview from "@/components/preview/pour-scroll";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("pour-scroll");

export const metadata = previewSeoDocumentToMetadata(seo);

export default function PourScrollPreviewRoute() {
  return <PourScrollPreview seo={seo} />;
}
