import VisualPresetPickerPreview from "@/components/preview/visual-preset-picker";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("visual-preset-picker");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function VisualPresetPickerRoute() {
  return <VisualPresetPickerPreview seo={seo} />;
}
