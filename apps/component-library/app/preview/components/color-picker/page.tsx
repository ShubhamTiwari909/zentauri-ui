import ColorPickerPreviewPage from "@/components/preview/color-picker";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("color-picker");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function ColorPickerPreviewRoute() {
  return <ColorPickerPreviewPage seo={seo} />;
}
