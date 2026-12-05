import FlashlightModePreview from "@/components/preview/flashlight-mode";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("flashlight-mode");

export const metadata = previewSeoDocumentToMetadata(seo);

export default function FlashlightModePreviewRoute() {
  return <FlashlightModePreview seo={seo} />;
}
