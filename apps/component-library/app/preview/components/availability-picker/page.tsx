import AvailabilityPickerPreviewPage from "@/components/preview/availability-picker";
import { previewSeoDocumentToMetadata } from "@/lib/preview-seo";
import { getPreviewSeo } from "@/lib/preview-seo-registry";

const seo = getPreviewSeo("availability-picker");
export const metadata = previewSeoDocumentToMetadata(seo);

export default function AvailabilityPickerPreviewRoute() {
  return <AvailabilityPickerPreviewPage seo={seo} />;
}
