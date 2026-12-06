import WheelPickerPreview from "@/components/preview/wheel-picker";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("wheel-picker");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function WheelPickerRoute() {
  return <WheelPickerPreview seo={seo} />;
}
